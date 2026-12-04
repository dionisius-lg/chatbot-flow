import { loginApi, storeAuth, clearAuth, getStoredAuthData } from '../../../config/api';

import type { User } from '../../../types';
import type { ServerHostOption } from '../components/SearchableHostSelect';

export const authService = {
    login: async (serverIp: string, username: string, password: string) => {
        return await loginApi(serverIp, username, password);
    },
    restoreSession: async () => {
        return await getStoredAuthData();
    },
    storeSession: async (
        token: string,
        refreshToken: string,
        serverIp: string,
        user: User,
        serverLabel?: string | null,
    ) => {
        await storeAuth(token, refreshToken, serverIp, user, serverLabel);
    },
    fetchServerHosts: async (): Promise<ServerHostOption[]> => {
        const baseUrl = import.meta.env.BASE_URL || '/';
        const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
        const timestamp = Date.now();
        const candidateUrls = [
            `${normalizedBase}server-host.json?t=${timestamp}`,
            `./server-host.json?t=${timestamp}`,
            `../server-host.json?t=${timestamp}`,
        ];

        for (const url of candidateUrls) {
            try {
                const res = await fetch(url, {
                    cache: 'no-store',
                    headers: { Accept: 'application/json' },
                });

                if (!res.ok) {
                    continue;
                }

                const rawText = await res.text();
                if (!rawText || !rawText.trim()) {
                    continue;
                }

                const parsed: unknown = JSON.parse(rawText);
                if (!Array.isArray(parsed)) {
                    continue;
                }

                const seenValues = new Set<string>();
                const validHosts: ServerHostOption[] = [];

                for (const item of parsed) {
                    if (
                        typeof item === 'object' &&
                        item !== null &&
                        'label' in item &&
                        'value' in item &&
                        typeof item.label === 'string' &&
                        typeof item.value === 'string'
                    ) {
                        const label = item.label.trim();
                        const value = item.value.trim();
                        if (label.length > 0 && value.length > 0 && !seenValues.has(value)) {
                            seenValues.add(value);
                            validHosts.push({ label, value });
                        }
                    }
                }

                return validHosts.sort((a, b) =>
                    a.label.localeCompare(b.label, undefined, { sensitivity: 'base', numeric: true }),
                );
            } catch {
                // Gracefully handle missing file, empty content, or malformed JSON
            }
        }

        return [];
    },
    logout: () => {
        clearAuth();
    },
};
