<script setup lang="ts">
import { computed } from 'vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import type {
  Conversation,
  ConversationPriority,
  ConversationStatus,
  TenantUser,
} from '@/types/helpdesk'

const props = defineProps<{
  conversation: Conversation
  users: TenantUser[]
}>()

const emit = defineEmits<{
  update: [
    changes: {
      status?: ConversationStatus
      priority?: ConversationPriority
      assignee_id?: number | null
    },
  ]
}>()

const statuses = [
  { value: 'open', label: 'Open' },
  { value: 'pending', label: 'Pending' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
]

const priorities = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]

// '' is the "nobody" option; the API wants null for that, so it's mapped on
// the way out rather than storing two different empty values.
const assignees = computed(() => [
  { value: '', label: 'Unassigned' },
  ...props.users.map((user) => ({ value: user.id, label: user.name })),
])

const status = computed({
  get: () => props.conversation.status,
  set: (value) => emit('update', { status: value as ConversationStatus }),
})

const priority = computed({
  get: () => props.conversation.priority,
  set: (value) => emit('update', { priority: value as ConversationPriority }),
})

const assignee = computed({
  get: () => props.conversation.assignee?.id ?? '',
  set: (value) => emit('update', { assignee_id: value === '' ? null : Number(value) }),
})
</script>

<template>
  <div class="toolbar">
    <AppSelect v-model="status" :label="$t('conversations.toolbar.status')" :options="statuses" />
    <AppSelect v-model="priority" :label="$t('conversations.toolbar.priority')" :options="priorities" />
    <AppSelect v-model="assignee" :label="$t('conversations.toolbar.assignee')" :options="assignees" />
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  padding: 0.75rem;
  border-bottom: 1px solid var(--color-border);
}
</style>
