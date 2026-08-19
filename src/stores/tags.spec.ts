import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useTagsStore } from '@/stores/tags'
import type { Tag } from '@/types/helpdesk'

vi.mock('@/lib/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const api = (await import('@/lib/api')).default as unknown as {
  get: ReturnType<typeof vi.fn>
  post: ReturnType<typeof vi.fn>
  patch: ReturnType<typeof vi.fn>
  delete: ReturnType<typeof vi.fn>
}

const billing: Tag = { id: 1, name: 'billing', colour: 'slate', usage_count: 4, curatable: true }

describe('tags store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    api.get.mockResolvedValue({ data: { data: [billing] } })
  })

  it('applies a tag by name so the API can create it if new', async () => {
    const store = useTagsStore()
    api.post.mockResolvedValue({ data: { data: [billing] } })

    const tags = await store.applyTo('conversations', 7, 'Billing')

    // By name, not id: one request for "apply this tag" whether or not it
    // existed, rather than making every caller branch the same way.
    expect(api.post).toHaveBeenCalledWith('/api/conversations/7/tags', { name: 'Billing' })
    expect(tags).toEqual([billing])
  })

  it('reloads the vocabulary after applying, since a new tag affects everything', async () => {
    const store = useTagsStore()
    api.post.mockResolvedValue({ data: { data: [billing] } })

    await store.applyTo('conversations', 7, 'new-tag')

    expect(api.get).toHaveBeenCalledWith('/api/tags')
  })

  it('works the same way for contacts', async () => {
    const store = useTagsStore()
    api.post.mockResolvedValue({ data: { data: [billing] } })

    await store.applyTo('contacts', 3, 'vip')

    // One vocabulary, two kinds of subject — so one code path, not two.
    expect(api.post).toHaveBeenCalledWith('/api/contacts/3/tags', { name: 'vip' })
  })

  it('surfaces a rejected tag name without throwing', async () => {
    const store = useTagsStore()
    api.post.mockRejectedValue({
      isAxiosError: true,
      response: { status: 422, data: { errors: { name: ['Already taken.'] } } },
    })

    expect(await store.applyTo('conversations', 7, 'billing')).toBeNull()
    expect(store.errors.name).toEqual(['Already taken.'])
  })

  it('merges one tag into another and reloads', async () => {
    const store = useTagsStore()
    const refund: Tag = { id: 2, name: 'refund', colour: 'slate', usage_count: 1, curatable: true }
    api.post.mockResolvedValue({ data: { data: refund } })

    expect(await store.merge(billing, refund)).toBe(true)

    expect(api.post).toHaveBeenCalledWith('/api/tags/1/merge', { into: 2 })
    // Counts move when tags merge, and a stale count is exactly what the
    // admin screen exists to make trustworthy.
    expect(api.get).toHaveBeenCalledWith('/api/tags')
  })

  it('reports a refused merge', async () => {
    const store = useTagsStore()
    api.post.mockRejectedValue({
      isAxiosError: true,
      response: { status: 422, data: { errors: { into: ['Invalid target.'] } } },
    })

    expect(await store.merge(billing, billing)).toBe(false)
    expect(store.errors.into).toEqual(['Invalid target.'])
  })
})
