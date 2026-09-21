<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import TagPicker from '@/components/tags/TagPicker.vue'
import { computed } from 'vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import SnoozeControl from '@/components/conversations/SnoozeControl.vue'
import type {
  Conversation,
  ConversationPriority,
  ConversationStatus,
  SnoozePreset,
  TenantUser,
  Tag,
} from '@/types/helpdesk'

const { t } = useI18n()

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
  tagsChanged: [tags: Tag[]]
  snooze: [options: { preset?: SnoozePreset; until?: string }]
  wake: []
}>()

// Built through t() rather than written out: these were missed by the first
// extraction pass because they sit in a script array rather than a template,
// which is exactly where hardcoded copy hides.
// Snoozed is deliberately absent, mirroring the API: it carries a wake time,
// and setting the status alone would produce a conversation that leaves the
// queue and never comes back. SnoozeControl is the way in.
const statuses = computed(() =>
  (['open', 'pending', 'resolved', 'closed'] as const).map((value) => ({
    value,
    label: t(`status.${value}`),
  })),
)

const priorities = computed(() =>
  (['low', 'normal', 'high', 'urgent'] as const).map((value) => ({
    value,
    label: t(`priority.${value}`),
  })),
)

// '' is the "nobody" option; the API wants null for that, so it's mapped on
// the way out rather than storing two different empty values.
const assignees = computed(() => [
  { value: '', label: t('conversations.filters.unassigned') },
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
    <AppSelect
      v-model="priority"
      :label="$t('conversations.toolbar.priority')"
      :options="priorities"
    />
    <AppSelect
      v-model="assignee"
      :label="$t('conversations.toolbar.assignee')"
      :options="assignees"
    />

    <SnoozeControl
      :conversation="conversation"
      @snooze="emit('snooze', $event)"
      @wake="emit('wake')"
    />
  </div>

  <TagPicker
    class="toolbar-tags"
    subject="conversations"
    :subject-id="conversation.id"
    :applied="conversation.tags ?? []"
    @changed="emit('tagsChanged', $event)"
  />
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  /* No bottom padding or border: the tags row below is part of the same block
     and carries both, so the two line up on the same left edge instead of the
     tags sitting flush against the pane. */
  padding: 0.75rem 0.75rem 0;
}

.toolbar-tags {
  padding: 0.6rem 0.75rem 0.75rem;
  border-bottom: 1px solid var(--color-border);
}
</style>
