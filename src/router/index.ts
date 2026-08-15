import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { useAuthStore } from '@/stores/auth'
import { useTenantStore } from '@/stores/tenant'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { guestOnly: true },
    },
    {
      // The token is the credential; the view resolves it before showing
      // anything.
      path: '/invitations/:token',
      name: 'invitation.accept',
      component: () => import('../views/InvitationAcceptView.vue'),
      meta: { guestOnly: true },
    },
  ],
})

router.beforeEach(async (to) => {
  const tenant = useTenantStore()
  const auth = useAuthStore()

  // Tenant first: which tenant we're on determines which API the auth
  // lookup below even talks to, and an unresolvable subdomain means there's
  // nothing to authenticate against.
  if (!tenant.initialized) {
    await tenant.fetch()
  }

  if (!auth.initialized) {
    await auth.fetchUser()
  }

  if (to.meta.guestOnly && auth.user) {
    return { name: 'home' }
  }
})

export default router
