import { beforeEach, describe, expect, it, vi } from 'vitest'
import InboxesView from '@/views/admin/InboxesView.vue'
import ProfileView from '@/views/ProfileView.vue'
import { mountWith, settle } from '@/test/mount'

vi.mock('@/lib/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const api = (await import('@/lib/api')).default as unknown as {
  get: ReturnType<typeof vi.fn>
  patch: ReturnType<typeof vi.fn>
}

const inbox = {
  id: 7,
  name: 'Support',
  channel: 'email',
  address: 'support@acme.test',
  signature: null,
  assignment_strategy: 'manual',
  members: [],
}

/**
 * The controls that decide who gets handed work.
 *
 * Both are single inputs that produce one request, and both are the kind of
 * thing that silently stops sending its value: the email preference beside
 * one of them shipped inert for a while because the API dropped the key and
 * the screen still said "Saved".
 */
describe('assignment controls', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.patch.mockResolvedValue({ data: { data: inbox } })
  })

  it('offers every strategy the API accepts and sends the stored value', async () => {
    api.get.mockImplementation((url: string) =>
      Promise.resolve(
        url === '/api/inboxes' ? { data: { data: [inbox] } } : { data: { data: [] } },
      ),
    )

    const wrapper = mountWith(InboxesView)
    await settle()

    const select = wrapper.find('.assignment select')
    const values = select.findAll('option').map((option) => option.element.value)

    // The stored values, not the labels. These are what the API's enum rule
    // validates against, so a typo here is a 422 the screen cannot explain.
    expect(values).toEqual(['manual', 'round_robin', 'least_busy'])

    // And the labels are English, not the key paths. Asserted separately
    // because the two fail independently: the values come from a constant in
    // the component, the labels from a lookup that silently renders its own
    // key when it misses.
    for (const label of select.findAll('option').map((option) => option.text())) {
      expect(label).not.toMatch(/admin\.inboxes/)
      expect(label.length).toBeGreaterThan(0)
    }

    await select.setValue('least_busy')
    await settle()

    expect(api.patch).toHaveBeenCalledWith('/api/inboxes/7', {
      assignment_strategy: 'least_busy',
    })
  })

  it('sends both profile preferences, not only the name', async () => {
    api.get.mockResolvedValue({ data: { data: [] } })

    const wrapper = mountWith(ProfileView)
    await settle()

    // Two: email notifications, and availability for assignment. Destructured
    // rather than indexed, so the types narrow and a missing one fails here
    // with a readable message instead of at setValue.
    const [emailCheckbox, availabilityCheckbox] = wrapper.findAll('.check input[type="checkbox"]')

    expect(emailCheckbox).toBeDefined()
    expect(availabilityCheckbox).toBeDefined()

    await emailCheckbox?.setValue(true)
    await availabilityCheckbox?.setValue(false)
    await wrapper.find('form').trigger('submit')
    await settle()

    expect(api.patch).toHaveBeenCalledWith(
      '/api/profile',
      expect.objectContaining({
        email_notifications: true,
        accepts_assignments: false,
      }),
    )
  })
})
