import { beforeEach, describe, expect, it, vi } from 'vitest'
import AuditLogView from '@/views/admin/AuditLogView.vue'
import CompanyView from '@/views/admin/CompanyView.vue'
import ProfileView from '@/views/ProfileView.vue'
import BusinessHoursView from '@/views/admin/BusinessHoursView.vue'
import CannedResponsesView from '@/views/CannedResponsesView.vue'
import InboxesView from '@/views/admin/InboxesView.vue'
import InvitationsView from '@/views/admin/InvitationsView.vue'
import PeopleView from '@/views/admin/PeopleView.vue'
import TagsView from '@/views/admin/TagsView.vue'
import { mountWith, settle } from '@/test/mount'

vi.mock('@/lib/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const api = (await import('@/lib/api')).default as unknown as {
  get: ReturnType<typeof vi.fn>
  post: ReturnType<typeof vi.fn>
  patch: ReturnType<typeof vi.fn>
  put: ReturnType<typeof vi.fn>
  delete: ReturnType<typeof vi.fn>
}

/**
 * Every screen, mounted and rendered.
 *
 * The cheapest test in the suite and, so far, the one that would have caught
 * the most expensive bug: a message vue-i18n could not compile threw inside
 * the render function and blanked two whole screens, while the type checker,
 * the linter and the build were all perfectly happy. Rendering is the only
 * thing that finds that, and rendering is all this does.
 */
/**
 * One representative row per endpoint, so every screen renders populated
 * rather than empty. Shapes match the API resources: a wrong shape here makes
 * the mount test pass against a payload the app will never receive.
 */
const FIXTURES: Record<string, unknown> = {
  '/api/users': {
    data: [
      {
        id: 1,
        name: 'Ada Lovelace',
        first_name: 'Ada',
        last_name: 'Lovelace',
        email: 'ada@acme.test',
        phone: null,
        role: 'agent',
        email_notifications: false,
        accepts_assignments: true,
        deactivated_at: null,
        last_seen_at: null,
      },
    ],
  },
  '/api/invitations': {
    data: [
      {
        id: 1,
        email: 'new@acme.test',
        role: 'agent',
        expires_at: '2030-01-01T00:00:00Z',
        accepted_at: null,
      },
    ],
  },
  '/api/inboxes': {
    data: [
      {
        id: 7,
        name: 'Support',
        channel: 'email',
        address: 'support@acme.test',
        signature: null,
        assignment_strategy: 'manual',
        members: [],
      },
    ],
  },
  '/api/business-hours': {
    data: { timezone: 'UTC', hours: [], open_now: false, next_opening_at: null },
  },
  '/api/tags': {
    data: [{ id: 1, name: 'billing', slug: 'billing', conversations_count: 2, contacts_count: 0 }],
  },
  '/api/audit-log': {
    data: [
      {
        id: 1,
        action: 'inbox.created',
        actor: { id: 1, name: 'Ada Lovelace' },
        subject_type: 'inbox',
        subject_id: 7,
        meta: { members: [] },
        created_at: '2026-08-29T09:00:00Z',
      },
    ],
    meta: { current_page: 1, last_page: 1, total: 1 },
  },
  '/api/tenant/profile': {
    data: {
      name: 'Acme',
      legal_name: null,
      public_name: 'Acme',
      support_email: null,
      support_phone: null,
      website_url: null,
      address: null,
    },
  },
  '/api/canned-responses': {
    data: [
      {
        id: 1,
        name: 'Greeting',
        shortcode: 'hi',
        body: 'Hello there.',
        is_shared: true,
        user: null,
      },
    ],
  },
  '/api/canned-responses/placeholders': {
    data: [{ token: 'contact.first_name', description: "The contact's first name" }],
  },
}

describe('admin screens render', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Answered per endpoint rather than with one blanket shape. A collection
    // where an object belongs is not the payload any screen will ever see, and
    // a test built on it exercises a case that cannot happen while missing the
    // ones that can.
    //
    // Every list answers with a row rather than an empty array, which is the
    // whole point: with [] each screen renders its empty state, so the labels
    // on a row, a select or a picker are never rendered and the raw-key check
    // below has nothing to look at. A missing message key on the busiest part
    // of a screen shipped green exactly that way once.
    api.get.mockImplementation((url: string) => Promise.resolve({ data: FIXTURES[url] }))
  })

  const screens = [
    ['People', PeopleView],
    ['Invitations', InvitationsView],
    ['Inboxes', InboxesView],
    ['Business hours', BusinessHoursView],
    ['Tags', TagsView],
    ['Audit log', AuditLogView],
    ['Company', CompanyView],
    ['Profile', ProfileView],
    ['Saved replies', CannedResponsesView],
  ] as const

  it.each(screens)('%s mounts without throwing', async (_name, component) => {
    const wrapper = mountWith(component)
    await settle()

    expect(wrapper.html()).not.toBe('')
  })

  it.each(screens)('%s renders text rather than raw message keys', async (_name, component) => {
    const wrapper = mountWith(component)
    await settle()

    // A key that does not exist renders as its own path rather than failing,
    // so "admin.tags.title" appearing on screen is the symptom to catch.
    expect(wrapper.text()).not.toMatch(/\b[a-z]+\.[a-z]+\.[a-zA-Z]+\b/)
  })
})
