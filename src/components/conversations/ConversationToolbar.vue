<script setup lang="ts">
import { computed } from 'vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import type { Conversation, ConversationPriority, ConversationStatus } from '@/types/helpdesk'
import type { TenantUser } from '@/types/helpdesk'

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
  <div class="flex flex-wrap gap-3 border-b border-line p-3">
    <AppSelect v-model="status" label="Status" :options="statuses" />
    <AppSelect v-model="priority" label="Priority" :options="priorities" />
    <AppSelect v-model="assignee" label="Assignee" :options="assignees" />
  </div>
</template>
