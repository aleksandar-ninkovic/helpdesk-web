import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAdminStore } from '@/stores/admin'

vi.mock('@/lib/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const api = (await import('@/lib/api')).default as unknown as {
  get: ReturnType<typeof vi.fn>
  post: ReturnType<typeof vi.fn>
  patch: ReturnType<typeof vi.fn>
  delete: ReturnType<typeof vi.fn>
}

const agent = { id: 2, name: 'Agent', role: 'agent' as const, deactivated_at: null }

describe('admin store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    api.get.mockResolvedValue({ data: { data: [] } })
  })

  it('asks for deactivated people, since this is the screen that shows them', async () => {
    const store = useAdminStore()

    await store.loadAll()

    expect(api.get).toHaveBeenCalledWith('/api/users', {
      params: { include_deactivated: 1 },
    })
  })

  it('reports a refused change rather than throwing', async () => {
    // The API enforces the authority rule; the UI only hides the buttons, so
    // a refusal has to be handled rather than crash the screen.
    api.patch.mockRejectedValue({ isAxiosError: true, response: { status: 403 } })
    const store = useAdminStore()

    const ok = await store.setRole(agent, 'admin')

    expect(ok).toBe(false)
    expect(store.errors.general).toBeDefined()
  })

  it('surfaces validation errors by field', async () => {
    api.post.mockRejectedValue({
      isAxiosError: true,
      response: { status: 422, data: { errors: { email: ['Already invited.'] } } },
    })
    const store = useAdminStore()

    const ok = await store.invite('taken@example.com', 'agent')

    expect(ok).toBe(false)
    expect(store.errors.email?.[0]).toBe('Already invited.')
  })

  it('refetches people after a successful role change', async () => {
    api.patch.mockResolvedValue({ data: {} })
    const store = useAdminStore()

    await store.setRole(agent, 'admin')

    expect(api.get).toHaveBeenCalledWith('/api/users', expect.anything())
  })

  it('deactivate and reactivate hit the right endpoints', async () => {
    api.post.mockResolvedValue({ data: {} })
    const store = useAdminStore()

    await store.setActive(agent, false)
    expect(api.post).toHaveBeenCalledWith('/api/users/2/deactivate')

    await store.setActive(agent, true)
    expect(api.post).toHaveBeenCalledWith('/api/users/2/reactivate')
  })

  it('reset clears everything for the next session', async () => {
    api.get.mockResolvedValue({ data: { data: [agent] } })
    const store = useAdminStore()
    await store.loadAll()

    store.reset()

    expect(store.people).toEqual([])
    expect(store.inboxes).toEqual([])
    expect(store.invitations).toEqual([])
  })
})
