import config from 'dotenv';

const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

export function buildFrontendUrl(path: string, query?: Record<string, string>): string {
    const base = frontendUrl.replace(/\/+$/, '');
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${base}${normalizedPath}`);
    if (query) {
        for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
    }
    return url.toString();
}