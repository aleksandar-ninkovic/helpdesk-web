import { beforeEach, describe, expect, it, vi } from 'vitest'
import TagPicker from '@/components/tags/TagPicker.vue'
import { useTagsStore } from '@/stores/tags'
import { mountWith, settle } from '@/test/mount'
import type { Tag } from '@/types/helpdesk'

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

const billing: Tag = { id: 1, name: 'billing', colour: 'slate', usage_count: 4, curatable: true }
const refund: Tag = { id: 2, name: 'refund', colour: 'slate', usage_count: 2, curatable: true }

/**
 * The add button, addressed explicitly.
 *
 * find('button') is ambiguous the moment a tag is applied — the first button
 * in the DOM is then that tag's remove control, so opening the menu would
 * silently detach something instead.
 */
function openMenu(wrapper: ReturnType<typeof picker>) {
  return wrapper.find('.add button').trigger('click')
}

function picker(applied: Tag[] = []) {
  return mountWith(TagPicker, {
    props: { subject: 'conversations', subjectId: 7, applied },
  })
}

describe('TagPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockResolvedValue({ data: { data: [billing, refund] } })
  })

  it('lists existing tags before offering to create one', async () => {
    const wrapper = picker()
    const store = useTagsStore()
    store.list = [billing, refund]

    await openMenu(wrapper)
    await wrapper.find('input').setValue('bill')
    await settle()

    const options = wrapper.findAll('.option').map((option) => option.text())

    // The order is the design. Most duplicates come from an agent not knowing
    // the tag existed, so what exists has to come first and "create" last.
    expect(options[0]).toContain('billing')
    expect(options.at(-1)).toContain('Create')
  })

  it('does not offer to create a tag that already exists', async () => {
    const wrapper = picker()
    useTagsStore().list = [billing, refund]

    await openMenu(wrapper)
    await wrapper.find('input').setValue('billing')
    await settle()

    expect(wrapper.text()).not.toContain('Create "billing"')
  })

  it('leaves out tags the subject already carries', async () => {
    const wrapper = picker([billing])
    useTagsStore().list = [billing, refund]

    await openMenu(wrapper)
    await settle()

    const options = wrapper.findAll('.option').map((option) => option.text())

    expect(options.join(' ')).not.toContain('billing')
    expect(options.join(' ')).toContain('refund')
  })

  it('applies a tag by name and reports the new set upward', async () => {
    const wrapper = picker()
    useTagsStore().list = [billing, refund]
    api.post.mockResolvedValue({ data: { data: [billing] } })

    await openMenu(wrapper)
    await settle()
    await wrapper.findAll('.option')[0]!.trigger('click')
    await settle()

    expect(api.post).toHaveBeenCalledWith('/api/conversations/7/tags', { name: 'billing' })
    expect(wrapper.emitted('changed')?.[0]).toEqual([[billing]])
  })

  it('detaches an applied tag', async () => {
    const wrapper = picker([billing, refund])
    api.delete.mockResolvedValue({})

    await wrapper.find('.detach').trigger('click')
    await settle()

    expect(api.delete).toHaveBeenCalledWith('/api/conversations/7/tags/1')
    // Reports what is left rather than refetching, so the parent updates in
    // place.
    expect(wrapper.emitted('changed')?.[0]).toEqual([[refund]])
  })
})
