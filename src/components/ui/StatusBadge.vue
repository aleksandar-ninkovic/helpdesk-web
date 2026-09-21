<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { computed } from 'vue'
import type { ConversationPriority, ConversationStatus } from '@/types/helpdesk'

const { t } = useI18n()

const props = defineProps<{
  status?: ConversationStatus
  priority?: ConversationPriority
}>()

/** Colour is a hint; the text is always shown, so a badge is never colour-only. */
// The enum value is the display text, so it has to be looked up rather
// than shown raw: a capitalised 'resolved' is English, not a label.
const label = computed(() =>
  props.status
    ? t(`status.${props.status}`)
    : props.priority
      ? t(`priority.${props.priority}`)
      : '',
)
</script>

<template>
  <span class="badge" :class="props.status ?? props.priority">{{ label }}</span>
</template>

<style scoped>
.badge {
  border-radius: 4px;
  padding: 0.05rem 0.35rem;
  font-size: 0.75rem;
  text-transform: capitalize;
  background: var(--color-background-mute);
  color: var(--color-text-dim);
}

.open {
  background: color-mix(in srgb, var(--brand) 18%, transparent);
  color: var(--brand);
}

.snoozed {
  /* Muted rather than coloured: a snoozed thread is deliberately not asking
     for attention, and giving it a colour would put it back in the eye. */
  background: var(--color-background-mute);
  color: var(--color-text-dim);
  font-style: italic;
}

.pending,
.high {
  background: color-mix(in srgb, var(--warning) 20%, transparent);
  color: var(--warning);
}

.urgent {
  background: color-mix(in srgb, var(--danger) 18%, transparent);
  color: var(--danger);
}

.closed,
.low {
  opacity: 0.7;
}
</style>
