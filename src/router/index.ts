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
      // Both paths render the same view: the id decides what the right pane
      // shows, and the list stays mounted between them.
      path: '/conversations',
      name: 'conversations',
      component: () => import('../views/ConversationsView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/conversations/:id',
      name: 'conversation',
      component: () => import('../views/ConversationsView.vue'),
      meta: { requiresAuth: true },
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
    return { name: 'conversations' }
  }

  // The API would refuse these anyway; this just avoids rendering a screen
  // that can only fill itself with 401s.
  if (to.meta.requiresAuth && !auth.user) {
    return { name: 'login' }
  }
})

export default router
