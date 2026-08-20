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
describe('admin screens render', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Answered per endpoint rather than with one blanket shape. A collection
    // where an object belongs is not the payload any screen will ever see, and
    // a test built on it exercises a case that cannot happen while missing the
    // ones that can.
    api.get.mockImplementation((url: string) =>
      Promise.resolve(
        url === '/api/business-hours'
          ? {
              data: {
                data: { timezone: 'UTC', hours: [], open_now: false, next_opening_at: null },
              },
            }
          : url === '/api/tenant/profile'
            ? {
                data: {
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
              }
            : { data: { data: [] } },
      ),
    )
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
