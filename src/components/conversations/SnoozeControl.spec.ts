import { describe, expect, it } from 'vitest'
import SnoozeControl from '@/components/conversations/SnoozeControl.vue'
import { mountWith } from '@/test/mount'
import type { Conversation } from '@/types/helpdesk'

function conversation(overrides: Partial<Conversation> = {}): Conversation {
  return {
    id: 1,
    subject: 'Broken widget',
    status: 'open',
    priority: 'normal',
    last_message_at: '2026-08-29T09:00:00Z',
    created_at: '2026-08-29T09:00:00Z',
    ...overrides,
  } as Conversation
}

describe('SnoozeControl', () => {
  it('offers the presets the API accepts', async () => {
    const wrapper = mountWith(SnoozeControl, { props: { conversation: conversation() } })

    await wrapper.find('button').trigger('click')

    const presets = wrapper.findAll('.preset')

    expect(presets).toHaveLength(3)

    // Labels, not key paths. The lookup renders its own key when it misses,
    // which is how a raw path reaches a screen.
    for (const preset of presets) {
      expect(preset.text()).not.toMatch(/conversations\.snooze/)
      expect(preset.text().length).toBeGreaterThan(0)
    }

    await presets[0]?.trigger('click')

    // The stored value, which is what the API's enum rule validates against.
    expect(wrapper.emitted('snooze')?.[0]).toEqual([{ preset: 'later_today' }])
  })

  it('sends a custom time as an instant rather than a local string', async () => {
    const wrapper = mountWith(SnoozeControl, { props: { conversation: conversation() } })

    await wrapper.find('button').trigger('click')
    await wrapper.find('input[type="datetime-local"]').setValue('2030-09-03T09:00')

    // The confirm button is the last one in the menu; the presets come first.
    await wrapper.findAll('button').at(-1)?.trigger('click')

    const emitted = wrapper.emitted('snooze')?.[0]?.[0] as { until?: string }

    // The input holds wall-clock text with no zone. Sent as-is the API would
    // read it as UTC and the reminder would land at the wrong hour for
    // anybody not on it.
    expect(emitted.until).toMatch(/Z$/)
    expect(new Date(emitted.until as string).toISOString()).toBe(emitted.until)
  })

  it('shows when it comes back instead of the button once snoozed', async () => {
    const wrapper = mountWith(SnoozeControl, {
      props: {
        conversation: conversation({
          status: 'snoozed',
          snoozed_until: '2030-09-03T07:00:00Z',
        }),
      },
    })

    expect(wrapper.text()).toContain('Snoozed until')
    expect(wrapper.findAll('.preset')).toHaveLength(0)

    await wrapper.find('button').trigger('click')

    expect(wrapper.emitted('wake')).toHaveLength(1)
  })

  it('will not offer a time that has already passed', async () => {
    const wrapper = mountWith(SnoozeControl, { props: { conversation: conversation() } })

    await wrapper.find('button').trigger('click')

    // A floor on the picker rather than only a message afterwards: the API
    // refuses a past time, and being told so after choosing one is a worse way
    // to find out than not being offered it.
    const min = wrapper.find('input[type="datetime-local"]').attributes('min')

    expect(min).toBeDefined()
    expect(new Date(min as string).getTime()).toBeGreaterThan(Date.now() - 120_000)
  })
})
