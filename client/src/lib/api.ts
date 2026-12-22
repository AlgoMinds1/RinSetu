export class ApiError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

// Production uses Vercel's same-origin proxy so browsers that restrict
// third-party cookies (notably mobile Safari) can keep the auth session.
const configuredApiUrl = (import.meta.env.PROD ? '/api/v1' : import.meta.env.VITE_API_URL || '/api/v1').replace(/\/+$/, '');

// Render/Vercel environment settings are sometimes entered as the API origin
// without its versioned route prefix. The server mounts every endpoint at
// /api/v1, so add that prefix when the configured value is only an origin.
export const API_BASE_URL = /^https?:\/\/[^/]+$/i.test(configuredApiUrl)
  ? `${configuredApiUrl}/api/v1`
  : configuredApiUrl;

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isFormData = init.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(init.headers as Record<string, string> | undefined),
  };

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let code = 'REQUEST_FAILED';
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error?.code) code = data.error.code;
      if (data?.error?.message) message = data.error.message;
    } catch {
      // ignore json parse failure
    }
    throw new ApiError(code, message, res.status);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}
