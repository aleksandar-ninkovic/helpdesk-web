import type { Router } from 'vue-router'
import api from '@/lib/api'
import { useAuthStore } from '@/stores/auth'

/**
 * Sends the user back to the login screen the moment the API says they are no
 * longer authenticated.
 *
 * The router guard only fetches the user once, when the app boots — after that
 * `auth.user` sits in memory whether or not the server still has a session. So
 * a session that expires mid-visit leaves the SPA convinced it is logged in:
 * navigation keeps working, lists keep rendering from state loaded earlier, and
 * the first request that actually needs the server comes back 401. Handled
 * locally, that surfaces as whatever the calling screen shows for "couldn't
 * load", which reads as a missing record rather than an expired login.
 *
 * Doing it here rather than in each store means every request is covered,
 * including ones written later by someone who never thought about expiry.
 *
 * Installed from main.ts rather than in api.ts because it needs the router and
 * the store, and both of those reach api.ts themselves — importing it the other
 * way round would be a cycle.
 */
export function installSessionExpiryHandler(router: Router): void {
  api.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401 && !isExpected(error)) {
        void redirectToLogin(router)
      }

      // Rethrown either way: the caller still needs to stop what it was doing,
      // and swallowing it here would leave screens rendering as though the
      // request had succeeded.
      return Promise.reject(error)
    },
  )
}

/**
 * A 401 that means something other than "your session ended".
 *
 * Checking whether anyone is logged in is expected to fail when nobody is —
 * that happens on every cold load of the login page, and redirecting on it
 * would be a loop.
 */
function isExpected(error: { config?: { url?: string } }): boolean {
  const url = error.config?.url ?? ''

  return url.endsWith('/api/user') || url.endsWith('/api/login')
}

async function redirectToLogin(router: Router): Promise<void> {
  const auth = useAuthStore()

  if (auth.user === null) {
    return
  }

  // Clears the other stores too, so the next person to log in on this browser
  // doesn't inherit what was on screen. Same reasoning as logout, which had
  // this problem once already.
  auth.forgetSession()

  const current = router.currentRoute.value

  if (current.name === 'login') {
    return
  }

  // Remembered so logging back in returns to whatever was being looked at,
  // rather than dumping the user at the top of the app.
  await router.push({
    name: 'login',
    query: { redirect: current.fullPath },
  })
}
