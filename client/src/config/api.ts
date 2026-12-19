const trimTrailingSlashes = (value: string): string =>
    value.replace(/\/+$/, "");

const configuredServerUrl = (import.meta.env.VITE_SERVER_URL ?? "").trim();

export const SERVER_URL = trimTrailingSlashes(configuredServerUrl).replace(
    /\/api$/,
    "",
);

export const API_BASE_URL = SERVER_URL ? `${SERVER_URL}/api` : "/api";

export function apiPath(path: string): string {
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${API_BASE_URL}${cleanPath}`;
}
