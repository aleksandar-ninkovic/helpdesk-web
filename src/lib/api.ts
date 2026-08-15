import axios from 'axios'

/**
 * The API origin for the tenant currently being viewed.
 *
 * Each tenant is served from its own subdomain (acme.laravel12.test), with
 * the API on the same host at a different port. Deriving the origin from
 * window.location rather than hardcoding it is what keeps a tenant's SPA
 * talking to its own tenant's API — a fixed URL would send every tenant's
 * requests to whichever host was baked in at build time.
 *
 * VITE_API_URL remains available as an explicit override for deployments
 * where the API isn't a sibling of the SPA, but setting it disables the
 * per-tenant derivation, so it should stay unset in development.
 */
const apiPort = import.meta.env.VITE_API_PORT ?? '8443'

export const API_URL =
  import.meta.env.VITE_API_URL ??
  `${window.location.protocol}//${window.location.hostname}:${apiPort}`

// Sanctum's SPA auth is cookie-based (see the lara12 API), not bearer tokens:
// withCredentials sends/receives the session + XSRF-TOKEN cookies, and
// withXSRFToken tells axios to attach the X-XSRF-TOKEN header even though the
// SPA and API count as different origins by browser rules (same host,
// different port).
const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  withXSRFToken: true,
})

/**
 * Must be called before login, logout, or accepting an invitation, so the
 * browser holds a fresh XSRF-TOKEN cookie to send back as the X-XSRF-TOKEN
 * header.
 */
export async function ensureCsrfCookie(): Promise<void> {
  await api.get('/sanctum/csrf-cookie')
}

export default api
