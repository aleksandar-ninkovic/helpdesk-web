import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useLookupsStore } from '@/stores/lookups'

vi.mock('@/lib/api', () => ({ default: { get: vi.fn() } }))

const api = (await import('@/lib/api')).default as unknown as { get: ReturnType<typeof vi.fn> }

describe('lookups store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('loads inboxes and colleagues', async () => {
    api.get
      .mockResolvedValueOnce({ data: { data: [{ id: 1, name: 'Support' }] } })
      .mockResolvedValueOnce({ data: { data: [{ id: 2, name: 'Agent' }] } })
    const store = useLookupsStore()

    await store.load()

    expect(store.inboxes).toHaveLength(1)
    expect(store.users).toHaveLength(1)
  })

  it('refetches every time, because these lists differ per user', async () => {
    // An admin sees every inbox, an agent only their own. Caching this across
    // a change of user is what once showed an agent an inbox they had no
    // access to.
    api.get.mockResolvedValue({ data: { data: [] } })
    const store = useLookupsStore()

    await store.load()
    await store.load()

    expect(api.get).toHaveBeenCalledTimes(4) // two endpoints, twice
  })

  it('reset clears what a previous session loaded', async () => {
    api.get
      .mockResolvedValueOnce({ data: { data: [{ id: 1, name: 'Billing' }] } })
      .mockResolvedValueOnce({ data: { data: [{ id: 2, name: 'Owner' }] } })
    const store = useLookupsStore()
    await store.load()

    store.reset()

    expect(store.inboxes).toEqual([])
    expect(store.users).toEqual([])
  })
})
