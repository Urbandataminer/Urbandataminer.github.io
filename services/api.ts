declare global {
  interface Window {
    __URBAN_DATA_CONFIG__?: { apiBase?: string };
  }
}

// Prefer the published configuration over an older Actions build secret.
const runtimeBase = import.meta.env.PROD
  ? window.__URBAN_DATA_CONFIG__?.apiBase
  : undefined;
const rawBase = runtimeBase ?? (import.meta.env.VITE_API_BASE as string | undefined);

/**
 * API base URL for production (e.g. https://api.example.com).
 * - If empty/undefined, we fall back to relative paths for local dev with Vite proxy.
 * - No trailing slash.
 */
export const API_BASE = (rawBase ?? '').replace(/\/+$/, '');

export function apiUrl(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  return API_BASE ? `${API_BASE}${p}` : p;
}

export function apiFetch(path: string, init?: RequestInit) {
  return fetch(apiUrl(path), init);
}
