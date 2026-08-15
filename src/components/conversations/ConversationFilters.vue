<script setup lang="ts">
import { computed } from 'vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import type { ConversationFilters } from '@/stores/conversations'
import type { Inbox, TenantUser } from '@/types/helpdesk'

const props = defineProps<{
  modelValue: ConversationFilters
  inboxes: Inbox[]
  users: TenantUser[]
}>()

const emit = defineEmits<{ 'update:modelValue': [value: ConversationFilters] }>()

/** One writable computed per filter, so each select edits a single field. */
function field<K extends keyof ConversationFilters>(key: K) {
  return computed({
    get: () => props.modelValue[key],
    set: (value) => emit('update:modelValue', { ...props.modelValue, [key]: value }),
  })
}

const inbox = field('inbox_id')
const status = field('status')
const assignee = field('assignee_id')

const inboxOptions = computed(() => [
  { value: '', label: 'All inboxes' },
  ...props.inboxes.map((i) => ({ value: i.id, label: i.name })),
])

const assigneeOptions = computed(() => [
  { value: '', label: 'Anyone' },
  ...props.users.map((u) => ({ value: u.id, label: u.name })),
])

const statusOptions = [
  { value: '', label: 'Any status' },
  { value: 'open', label: 'Open' },
  { value: 'pending', label: 'Pending' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
]
</script>

<template>
  <div class="grid grid-cols-3 gap-2 border-b border-line p-3">
    <AppSelect v-model="inbox" label="Inbox" :options="inboxOptions" />
    <AppSelect v-model="status" label="Status" :options="statusOptions" />
    <AppSelect v-model="assignee" label="Assignee" :options="assigneeOptions" />
  </div>
</template>
