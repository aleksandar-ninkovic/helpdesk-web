import axios from 'axios'

export const API_URL = import.meta.env.VITE_API_URL ?? 'https://laravel12.test:8443'

// Sanctum's SPA auth is cookie-based (see the lara12 API), not bearer tokens:
// withCredentials sends/receives the session + XSRF-TOKEN cookies, and
// withXSRFToken tells axios to attach the X-XSRF-TOKEN header even though the
// SPA (laravel12.test) and API (laravel12.test:8443) are different origins
// by browser rules (same host, different port).
const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  withXSRFToken: true,
})

/**
 * Must be called before login/register/logout so the browser has a fresh
 * XSRF-TOKEN cookie to send back as the X-XSRF-TOKEN header.
 */
export async function ensureCsrfCookie(): Promise<void> {
  await api.get('/sanctum/csrf-cookie')
}

export default api
