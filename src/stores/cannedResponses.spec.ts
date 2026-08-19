import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useCannedResponsesStore } from '@/stores/cannedResponses'
import type { CannedResponse } from '@/types/helpdesk'

vi.mock('@/lib/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const api = (await import('@/lib/api')).default as unknown as {
  get: ReturnType<typeof vi.fn>
  post: ReturnType<typeof vi.fn>
  patch: ReturnType<typeof vi.fn>
  delete: ReturnType<typeof vi.fn>
}

const reply: CannedResponse = {
  id: 3,
  name: 'Refund policy',
  shortcode: 'refund',
  body: 'Hi {{contact.first_name}}',
  shared: true,
  editable: true,
  promotable: false,
}

describe('canned responses store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    api.get.mockResolvedValue({ data: { data: [reply] } })
  })

  it('asks only for its own list by default', async () => {
    const store = useCannedResponsesStore()

    await store.load()

    // The picker wants the short list. Fifty colleagues' shorthand would make
    // it useless for the job it exists to do.
    expect(api.get).toHaveBeenCalledWith('/api/canned-responses', { params: {} })
  })

  it('asks for everyone when told to', async () => {
    const store = useCannedResponsesStore()

    await store.load(true)

    expect(api.get).toHaveBeenCalledWith('/api/canned-responses', { params: { all: 1 } })
  })

  it('fetches the rendered body rather than substituting locally', async () => {
    const store = useCannedResponsesStore()
    api.get.mockResolvedValue({ data: { data: { body: 'Hi Ana' } } })

    const body = await store.render(7, reply)

    // The values come from records the client doesn't hold, and the agent
    // should see the real text before it goes near a customer.
    expect(body).toBe('Hi Ana')
    expect(api.get).toHaveBeenCalledWith('/api/conversations/7/canned-responses/3')
  })

  it('returns null when a reply cannot be rendered', async () => {
    const store = useCannedResponsesStore()
    api.get.mockRejectedValue(new Error('gone'))

    // Null rather than throwing: the picker shows a message and stays open
    // instead of inserting nothing and looking like it worked.
    expect(await store.render(7, reply)).toBeNull()
  })

  it('reloads with the same scope after a write', async () => {
    const store = useCannedResponsesStore()
    api.post.mockResolvedValue({ data: { data: reply } })

    await store.save({ name: 'x', body: 'y', shortcode: null, shared: false }, undefined, true)

    // Saving from the management screen must not silently narrow the list
    // back to the agent's own.
    expect(api.get).toHaveBeenLastCalledWith('/api/canned-responses', { params: { all: 1 } })
  })

  it('reports a refusal without throwing', async () => {
    const store = useCannedResponsesStore()
    api.post.mockRejectedValue({
      isAxiosError: true,
      response: { status: 422, data: { errors: { shortcode: ['Taken.'] } } },
    })

    expect(await store.save({ name: 'x', body: 'y', shortcode: 'a', shared: false })).toBe(false)
    expect(store.errors.shortcode).toEqual(['Taken.'])
  })
})
