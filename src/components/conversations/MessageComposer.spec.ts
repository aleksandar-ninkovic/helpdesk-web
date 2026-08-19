import { beforeEach, describe, expect, it, vi } from 'vitest'
import MessageComposer from '@/components/conversations/MessageComposer.vue'
import { useCannedResponsesStore } from '@/stores/cannedResponses'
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

const reply = {
  id: 3,
  name: 'Refund policy',
  shortcode: 'refund',
  body: 'Hi {{contact.first_name}}',
  shared: true,
  editable: true,
  promotable: false,
}

function composer() {
  return mountWith(MessageComposer, { props: { errors: {}, conversationId: 7 } })
}

describe('MessageComposer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockResolvedValue({ data: { data: [reply] } })
  })

  async function typeSlash(wrapper: ReturnType<typeof composer>, value = '/ref') {
    const field = wrapper.find('textarea')
    await field.setValue(value)
    await field.trigger('input')
    await settle()

    return field
  }

  it('opens the reply menu on a slash', async () => {
    const wrapper = composer()
    useCannedResponsesStore().list = [reply]

    await typeSlash(wrapper)

    expect(wrapper.find('.suggestions').exists()).toBe(true)
    expect(wrapper.text()).toContain('Refund policy')
  })

  it('stays shut after Escape, rather than reopening on the next keystroke', async () => {
    const wrapper = composer()
    useCannedResponsesStore().list = [reply]

    const field = await typeSlash(wrapper)
    await field.trigger('keydown', { key: 'Escape' })
    await settle()

    expect(wrapper.find('.suggestions').exists()).toBe(false)

    // The bug this pins: detection runs on every caret event, so without a
    // memory of the dismissal the very next key reopened the menu over the
    // same token and Escape appeared to do nothing.
    await field.trigger('keyup')
    await settle()

    expect(wrapper.find('.suggestions').exists()).toBe(false)
  })

  it('does not open on a slash inside a word', async () => {
    const wrapper = composer()
    useCannedResponsesStore().list = [reply]

    // Without the boundary rule, every URL and every "24/7" opens the menu.
    await typeSlash(wrapper, 'we are open 24/7')

    expect(wrapper.find('.suggestions').exists()).toBe(false)
  })

  it('inserts the rendered reply, not the raw template', async () => {
    const wrapper = composer()
    useCannedResponsesStore().list = [reply]
    api.get.mockResolvedValue({ data: { data: { body: 'Hi Ana' } } })

    const field = await typeSlash(wrapper)
    await field.trigger('keydown', { key: 'Enter' })
    await settle()

    // The placeholder is filled server-side against this conversation, so the
    // agent never sees "{{contact.first_name}}" in the box.
    expect((field.element as HTMLTextAreaElement).value).toBe('Hi Ana')
  })

  it('lets Enter make a newline when the menu is closed', async () => {
    const wrapper = composer()
    const field = wrapper.find('textarea')

    await field.setValue('first line')
    await field.trigger('input')
    const event = { key: 'Enter', preventDefault: vi.fn() }
    await field.trigger('keydown', event)

    // An agent unable to start a paragraph would notice long before they
    // noticed the shortcut, so interception has to be conditional.
    expect(event.preventDefault).not.toHaveBeenCalled()
  })

  it('holds picked files until send and can drop one', async () => {
    const wrapper = composer()

    const file = new File(['bytes'], 'contract.pdf', { type: 'application/pdf' })
    const input = wrapper.find('input[type="file"]')

    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')

    expect(wrapper.text()).toContain('contract.pdf')

    await wrapper.find('.picked .remove').trigger('click')

    // Nothing is uploaded until send, so removing costs a click rather than
    // an upload to undo.
    expect(wrapper.text()).not.toContain('contract.pdf')
    expect(api.post).not.toHaveBeenCalled()
  })
})
