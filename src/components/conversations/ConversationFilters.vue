<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { computed } from 'vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import type { ConversationFilters } from '@/stores/conversations'
import type { Inbox, TenantUser } from '@/types/helpdesk'

const { t } = useI18n()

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
  { value: '', label: t('conversations.filters.allInboxes') },
  ...props.inboxes.map((i) => ({ value: i.id, label: i.name })),
])

const assigneeOptions = computed(() => [
  { value: '', label: t('conversations.filters.anyone') },
  ...props.users.map((u) => ({ value: u.id, label: u.name })),
])

// Built through t() rather than written out. These were hardcoded English
// until 2026-08-29: they sit in a script array rather than a template, which
// is exactly where the first extraction pass missed things, and the key for
// the first one had been sitting unused in en.ts ever since.
//
// Snoozed is offered here even though the toolbar will not set it, because
// asking for it is how somebody reviews what they have put down: the API
// hides snoozed threads from the default list and shows them on request.
const statusOptions = computed(() => [
  { value: '', label: t('conversations.filters.anyStatus') },
  ...(['open', 'pending', 'snoozed', 'resolved', 'closed'] as const).map((value) => ({
    value,
    label: t(`status.${value}`),
  })),
])
</script>

<template>
  <div class="filters">
    <AppSelect v-model="inbox" :label="$t('conversations.filters.inbox')" :options="inboxOptions" />
    <AppSelect
      v-model="status"
      :label="$t('conversations.filters.status')"
      :options="statusOptions"
    />
    <AppSelect
      v-model="assignee"
      :label="$t('conversations.filters.assignee')"
      :options="assigneeOptions"
    />
  </div>
</template>

<style scoped>
.filters {
  display: grid;
  /* minmax(0, …) rather than 1fr: a grid item defaults to min-width:auto, so a
     select refuses to shrink below its longest option ("Unassigned", a long
     name) and spills out of the pane. The 0 minimum lets it be clipped to its
     share instead. */
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
  padding: 0.75rem;
  border-bottom: 1px solid var(--color-border);
}
</style>
