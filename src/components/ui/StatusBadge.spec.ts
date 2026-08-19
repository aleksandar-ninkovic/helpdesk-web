import { describe, expect, it } from 'vitest'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import { mountWith } from '@/test/mount'

describe('StatusBadge', () => {
  it('shows a looked-up label rather than the stored value', () => {
    const badge = mountWith(StatusBadge, { props: { status: 'resolved' } })

    // The enum value used to be the display text, capitalised by CSS — which
    // meant the English was the stored value. This is the assertion that keeps
    // them apart.
    expect(badge.text()).toBe('Resolved')
  })

  it('keeps the raw value as the class, so styling still keys off the enum', () => {
    const badge = mountWith(StatusBadge, { props: { status: 'closed' } })

    expect(badge.classes()).toContain('closed')
  })

  it('labels a priority the same way', () => {
    expect(mountWith(StatusBadge, { props: { priority: 'urgent' } }).text()).toBe('Urgent')
  })
})
