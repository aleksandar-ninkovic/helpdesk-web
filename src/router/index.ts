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
    // Admin area. Three full pages rather than nested router views: the
    // sub-nav is one shared component, and a flat list is easier to follow
    // than a layout route with children.
    {
      path: '/saved-replies',
      name: 'cannedResponses',
      component: () => import('../views/CannedResponsesView.vue'),
      // Any agent: personal replies are their own tool, not an admin feature.
      meta: { requiresAuth: true },
    },
    {
      path: '/admin/people',
      name: 'admin.people',
      component: () => import('../views/admin/PeopleView.vue'),
      meta: { requiresAuth: true, requiresFullAccess: true },
    },
    {
      path: '/admin/invitations',
      name: 'admin.invitations',
      component: () => import('../views/admin/InvitationsView.vue'),
      meta: { requiresAuth: true, requiresFullAccess: true },
    },
    {
      path: '/admin/tags',
      name: 'admin.tags',
      component: () => import('../views/admin/TagsView.vue'),
      meta: { requiresAuth: true, requiresFullAccess: true },
    },
    {
      path: '/admin/business-hours',
      name: 'admin.businessHours',
      component: () => import('../views/admin/BusinessHoursView.vue'),
      meta: { requiresAuth: true, requiresFullAccess: true },
    },
    {
      path: '/admin/inboxes',
      name: 'admin.inboxes',
      component: () => import('../views/admin/InboxesView.vue'),
      meta: { requiresAuth: true, requiresFullAccess: true },
    },
    {
      // Not under /admin: it is your own profile, not administration, and any
      // agent has one.
      path: '/profile',
      name: 'profile',
      component: () => import('../views/ProfileView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/admin/company',
      name: 'admin.company',
      component: () => import('../views/admin/CompanyView.vue'),
      meta: { requiresAuth: true, requiresFullAccess: true },
    },
    {
      path: '/admin/audit-log',
      name: 'admin.auditLog',
      component: () => import('../views/admin/AuditLogView.vue'),
      meta: { requiresAuth: true, requiresFullAccess: true },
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

  // Same again for the admin area: every endpoint behind it enforces its own
  // policy, so this only avoids showing an agent a screen of refusals.
  const fullAccess = auth.user?.role === 'owner' || auth.user?.role === 'admin'

  if (to.meta.requiresFullAccess && !fullAccess) {
    return { name: 'conversations' }
  }
})

export default router
