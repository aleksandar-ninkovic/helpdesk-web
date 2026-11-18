import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import ConversationsView from '@/views/ConversationsView.vue'
import ConversationFilters from '@/components/conversations/ConversationFilters.vue'
import SnoozeControl from '@/components/conversations/SnoozeControl.vue'
import { mountWith, settle } from '@/test/mount'
import type { Conversation } from '@/types/helpdesk'

vi.mock('@/lib/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const api = (await import('@/lib/api')).default as unknown as { get: ReturnType<typeof vi.fn> }

const conversation: Conversation = {
  id: 1,
  subject: 'Broken widget',
  status: 'open',
  priority: 'normal',
  last_message_at: '2026-08-29T09:00:00Z',
  created_at: '2026-08-29T09:00:00Z',
  snoozed_until: null,
  inbox: {
    id: 7,
    name: 'Support',
    channel: 'email',
    address: 'support@acme.test',
    assignment_strategy: 'manual',
  },
  contact: { id: 3, name: 'Ana', email: 'ana@example.com' },
  assignee: { id: 2, name: 'Ada' },
  tags: [],
  messages: [],
} as unknown as Conversation

const FIXTURES: Record<string, unknown> = {
  '/api/conversations': { data: [conversation], meta: { current_page: 1, last_page: 1, total: 1 } },
  '/api/conversations/1': { data: conversation },
  '/api/conversations/1/siblings': { data: [] },
  '/api/inboxes': { data: [conversation.inbox] },
  '/api/users': { data: [{ id: 2, name: 'Ada', role: 'agent', deactivated_at: null }] },
  '/api/tags': { data: [] },
  '/api/canned-responses': { data: [] },
  '/api/canned-responses/placeholders': { data: [] },
}

/**
 * The agent console's main screen, mounted and rendered.
 *
 * It had no test at all until 2026-08-29, which is how two separate batches of
 * raw message keys reached it: the filter labels and the snooze button both
 * render their own key path when the lookup misses, and nothing here was ever
 * rendering them to notice. Every other screen is covered by
 * AdminScreens.spec; this is the one the product is actually used through.
 */
describe('ConversationsView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockImplementation((url: string) =>
      Promise.resolve({ data: FIXTURES[url] ?? { data: [] } }),
    )
  })

  /** A real router: the view reads route.params.id to decide what is open. */
  function router() {
    return createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'conversations', component: { template: '<div />' } },
        { path: '/conversations/:id', name: 'conversation', component: { template: '<div />' } },
      ],
    })
  }

  async function mount() {
    const r = router()
    await r.push('/conversations/1')
    await r.isReady()

    const wrapper = mountWith(ConversationsView, { global: { plugins: [r] } })
    await settle()

    return wrapper
  }

  it('mounts without throwing', async () => {
    const wrapper = await mount()

    expect(wrapper.html()).not.toBe('')
  })

  it('renders text rather than raw message keys', async () => {
    const wrapper = await mount()

    // A key that does not exist renders as its own path, so a dotted path
    // appearing on screen is the symptom to catch.
    expect(wrapper.text()).not.toMatch(/\bconversations\.[a-z]+/i)
    expect(wrapper.text()).not.toMatch(/\b[a-z]+\.[a-z]+\.[a-zA-Z]+\b/)
  })

  it('labels every filter, rather than showing its key', async () => {
    const wrapper = await mount()

    const filters = wrapper.findComponent(ConversationFilters)

    expect(filters.exists()).toBe(true)
    expect(filters.text()).not.toMatch(/conversations\.filters/)
  })

  it('labels the snooze control, rather than showing its key', async () => {
    const wrapper = await mount()

    const snooze = wrapper.findComponent(SnoozeControl)

    expect(snooze.exists()).toBe(true)
    expect(snooze.text()).not.toMatch(/conversations\.snooze/)
    expect(snooze.text()).toContain('Snooze')
  })
})
