import { describe, expect, it } from 'vitest'
import ConversationListItem from '@/components/conversations/ConversationListItem.vue'
import { mountWith } from '@/test/mount'
import type { Conversation, Tag } from '@/types/helpdesk'

function tag(id: number, name: string): Tag {
  return { id, name, colour: 'slate', curatable: true }
}

function row(tags: Tag[] = []): Conversation {
  return {
    id: 1,
    subject: 'Password reset',
    status: 'open',
    priority: 'normal',
    last_message_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    tags,
  }
}

describe('ConversationListItem', () => {
  it('shows the tags a conversation carries', () => {
    const item = mountWith(ConversationListItem, {
      props: { conversation: row([tag(1, 'billing')]), selected: false },
    })

    expect(item.text()).toContain('billing')
  })

  it('caps them and counts the rest', () => {
    const item = mountWith(ConversationListItem, {
      props: {
        conversation: row([1, 2, 3, 4, 5].map((n) => tag(n, `tag-${n}`))),
        selected: false,
      },
    })

    // A row is a scannable index: three tags say what this is about, ten push
    // the subject off the screen and say less.
    expect(item.findAll('.row-tag')).toHaveLength(3)
    expect(item.text()).toContain('+2')
  })

  it('renders nothing extra when there are no tags', () => {
    const item = mountWith(ConversationListItem, {
      props: { conversation: row(), selected: false },
    })

    expect(item.findAll('.row-tag')).toHaveLength(0)
    expect(item.text()).not.toContain('+')
  })
})
