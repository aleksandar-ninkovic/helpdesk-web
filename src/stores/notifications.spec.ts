import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useNotificationsStore } from '@/stores/notifications'

vi.mock('@/lib/api', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))

const api = (await import('@/lib/api')).default as unknown as {
  get: ReturnType<typeof vi.fn>
  post: ReturnType<typeof vi.fn>
}

function page(unread: number, count = unread) {
  return {
    data: {
      data: Array.from({ length: count }, (_, i) => ({
        id: `n${i}`,
        conversation_id: 7,
        subject: 'Password reset',
        author_name: 'Ana',
        visibility: 'public',
        read_at: null,
        created_at: '2026-08-25T09:00:00Z',
      })),
      meta: { unread },
    },
  }
}

describe('notifications store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('reports how many arrived since the last poll, so a caller can decide about sound', async () => {
    const store = useNotificationsStore()

    api.get.mockResolvedValueOnce(page(1))
    expect(await store.load()).toBe(1)

    api.get.mockResolvedValueOnce(page(3))
    // Two more than last time — the store counts the delta rather than
    // deciding anything about audio itself.
    expect(await store.load()).toBe(2)
  })

  it('reports nothing new when the count has not moved', async () => {
    const store = useNotificationsStore()

    api.get.mockResolvedValue(page(2))

    await store.load()

    expect(await store.load()).toBe(0)
  })

  it('keeps the last known count when a poll fails', async () => {
    const store = useNotificationsStore()

    api.get.mockResolvedValueOnce(page(4))
    await store.load()

    api.get.mockRejectedValueOnce(new Error('offline'))

    // A failed poll is not worth reporting: the next one is along shortly and
    // blanking the badge would read as "you have nothing".
    expect(await store.load()).toBe(0)
    expect(store.unread).toBe(4)
  })

  it('clears the badge immediately and tells the server after', async () => {
    const store = useNotificationsStore()

    api.get.mockResolvedValue(page(3))
    api.post.mockResolvedValue({})
    await store.load()

    await store.markAllRead()

    expect(store.unread).toBe(0)
    expect(api.post).toHaveBeenCalledWith('/api/notifications/read')
  })

  it('does not call the server when there is nothing unread', async () => {
    const store = useNotificationsStore()

    api.get.mockResolvedValue(page(0, 2))
    await store.load()

    await store.markAllRead()

    expect(api.post).not.toHaveBeenCalled()
  })

  it('remembers the mute choice per browser', () => {
    const store = useNotificationsStore()

    store.setMuted(true)

    // Per browser rather than per account: the same person at a quiet desk and
    // in an open office wants different answers.
    expect(localStorage.getItem('notifications.muted')).toBe('1')
  })

  it("forgets everything on reset, since notifications are one agent's", async () => {
    const store = useNotificationsStore()

    api.get.mockResolvedValue(page(2))
    await store.load()

    store.reset()

    expect(store.list).toEqual([])
    expect(store.unread).toBe(0)
  })
})
