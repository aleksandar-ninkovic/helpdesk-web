<script setup lang="ts">
import { RouterLink } from 'vue-router'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import type { Conversation } from '@/types/helpdesk'

defineProps<{
  conversation: Conversation
  selected: boolean
}>()

/** Short relative-ish time; enough for a list, not worth a date library. */
function when(iso: string | null): string {
  if (!iso) return ''

  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000)

  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}h ago`

  return `${Math.round(minutes / 1440)}d ago`
}
</script>

<template>
  <RouterLink
    :to="{ name: 'conversation', params: { id: conversation.id } }"
    class="block border-b border-line px-4 py-3 no-underline transition"
    :class="selected ? 'bg-surface-mute' : 'hover:bg-surface-soft'"
  >
    <div class="flex items-baseline justify-between gap-2">
      <span class="truncate font-medium text-heading">
        {{ conversation.subject ?? '(no subject)' }}
      </span>
      <span class="muted shrink-0">{{ when(conversation.last_message_at) }}</span>
    </div>

    <div class="muted truncate">
      {{ conversation.contact?.name ?? conversation.contact?.email ?? 'Unknown contact' }}
      <template v-if="conversation.inbox"> · {{ conversation.inbox.name }}</template>
    </div>

    <div class="mt-1 flex items-center gap-1">
      <StatusBadge :status="conversation.status" />
      <StatusBadge v-if="conversation.priority !== 'normal'" :priority="conversation.priority" />
      <span v-if="conversation.assignee?.name" class="muted">
        → {{ conversation.assignee.name }}
      </span>
    </div>
  </RouterLink>
</template>
