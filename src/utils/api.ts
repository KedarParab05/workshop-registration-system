/**
 * API utility for making authenticated requests to the backend services.
 * Automatically attaches JWT Bearer token from localStorage, prevents stale browser HTTP caching,
 * and safely retries idempotent GET requests once if Render is waking from a cold start.
 */

const RENDER_BACKEND_URL = 'https://workshop-registration-system-9fbd.onrender.com';

export const getApiBase = (): string => {
  const envBase = (import.meta.env.VITE_API_BASE || '').trim();
  if (envBase && !envBase.includes('localhost:8081')) {
    if (envBase.includes('localhost:8080') && typeof window !== 'undefined') {
      return '';
    }
    return envBase.replace(/\/$/, '');
  }
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    return '';
  }
  return RENDER_BACKEND_URL;
};

export const API_BASE = getApiBase();

/**
 * Fetch with AbortController timeout (default 45s to accommodate Render free-tier cold-starts).
 * Never caches API responses in browser HTTP cache (`cache: 'no-store'`).
 * Retries idempotent GET requests at most once on transient network/timeout failure.
 */
export async function apiFetch(
  path: string,
  options: RequestInit = {},
  timeoutMs = 45000
): Promise<Response> {
  const method = (options.method || 'GET').toUpperCase();
  const isIdempotentGet = method === 'GET' || method === 'HEAD';
  const maxAttempts = isIdempotentGet ? 2 : 1;

  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timerId = setTimeout(() => controller.abort(), timeoutMs);
    const token = localStorage.getItem('wh_jwt_token');
    const base = getApiBase();
    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
    const headers: Record<string, string> = {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...((options.headers as Record<string, string>) || {}),
    };

    try {
      const res = await fetch(`${base}${path}`, {
        ...options,
        cache: 'no-store',
        signal: options.signal || controller.signal,
        headers,
      });
      clearTimeout(timerId);

      // Retry idempotent GET once if Render returns 502/503/504 during cold-start boot
      if (isIdempotentGet && attempt < maxAttempts && (res.status === 502 || res.status === 503 || res.status === 504)) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      return res;
    } catch (err: any) {
      clearTimeout(timerId);
      lastError = err;
      // Do not retry if caller explicitly aborted
      if (options.signal?.aborted) {
        throw err;
      }
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

export function saveToken(token: string) {
  localStorage.setItem('wh_jwt_token', token);
}

export function clearToken() {
  localStorage.removeItem('wh_jwt_token');
}

export function getToken(): string | null {
  return localStorage.getItem('wh_jwt_token');
}
