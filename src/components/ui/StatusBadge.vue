<script setup lang="ts">
import type { ConversationPriority, ConversationStatus } from '@/types/helpdesk'

const props = defineProps<{
  status?: ConversationStatus
  priority?: ConversationPriority
}>()

/**
 * Colour carries meaning here, so the text is always shown too — a badge that
 * only differs by hue is unreadable to anyone who can't distinguish them.
 */
const statusTone: Record<ConversationStatus, string> = {
  open: 'bg-brand/15 text-brand',
  pending: 'bg-amber-500/15 text-amber-600',
  resolved: 'bg-sky-500/15 text-sky-600',
  closed: 'bg-line-strong/20 opacity-70',
}

const priorityTone: Record<ConversationPriority, string> = {
  low: 'opacity-60',
  normal: 'opacity-70',
  high: 'bg-orange-500/15 text-orange-600',
  urgent: 'bg-danger/15 text-danger',
}

const label = props.status ?? props.priority ?? ''
const tone = props.status ? statusTone[props.status] : priorityTone[props.priority!]
</script>

<template>
  <span class="rounded px-1.5 py-0.5 text-xs capitalize" :class="tone">{{ label }}</span>
</template>
