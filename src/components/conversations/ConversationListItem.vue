<script setup lang="ts">
import { RouterLink } from 'vue-router'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import type { Conversation } from '@/types/helpdesk'

defineProps<{
  conversation: Conversation
  selected: boolean
}>()

/** Short relative time; enough for a list, not worth a date library. */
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
    class="row"
    :class="{ selected }"
  >
    <div class="line">
      <span class="subject">{{ conversation.subject ?? '(no subject)' }}</span>
      <span class="muted when">{{ when(conversation.last_message_at) }}</span>
    </div>

    <div class="muted line">
      <span class="subject">
        {{ conversation.contact?.name ?? conversation.contact?.email ?? 'Unknown contact' }}
        <template v-if="conversation.inbox"> · {{ conversation.inbox.name }}</template>
      </span>
    </div>

    <div class="badges">
      <StatusBadge :status="conversation.status" />
      <StatusBadge v-if="conversation.priority !== 'normal'" :priority="conversation.priority" />
      <span v-if="conversation.assignee?.name" class="muted">
        → {{ conversation.assignee.name }}
      </span>
    </div>
  </RouterLink>
</template>

<style scoped>
.row {
  display: block;
  padding: 0.7rem 1rem;
  border-bottom: 1px solid var(--color-border);
  color: inherit;
  text-decoration: none;
}

.row:hover {
  background: var(--color-background-soft);
  text-decoration: none;
}

.row.selected {
  background: var(--color-background-mute);
}

.line {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
}

/* Long subjects and contact names must not push the timestamp off the row. */
.subject {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--color-heading);
}

.muted .subject {
  color: inherit;
}

.when {
  flex-shrink: 0;
}

.badges {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  margin-top: 0.25rem;
}
</style>
