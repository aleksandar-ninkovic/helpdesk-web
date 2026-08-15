<script setup lang="ts">
import type { Message } from '@/types/helpdesk'

const props = defineProps<{ message: Message }>()

const isNote = props.message.visibility === 'internal'
const fromContact = props.message.author?.kind === 'contact'
</script>

<template>
  <article class="panel bubble" :class="{ note: isNote, outbound: !fromContact }">
    <header>
      <span class="who">
        {{ message.author?.name ?? 'Unknown' }}
        <span class="muted">{{ fromContact ? 'contact' : 'agent' }}</span>
      </span>
      <span v-if="isNote" class="tag">internal note</span>
    </header>

    <p class="body">{{ message.body_text }}</p>
  </article>
</template>

<style scoped>
.bubble {
  padding: 0.7rem 0.8rem;
}

/* An internal note must never be mistaken for something the customer saw, so
   it gets its own colour and an explicit label rather than a subtle cue. */
.note {
  border-color: color-mix(in srgb, var(--warning) 45%, transparent);
  background: color-mix(in srgb, var(--warning) 7%, transparent);
}

/* Agent messages are indented, so the direction of the thread is visible at a
   glance without reading the names. */
.outbound {
  margin-left: 1.5rem;
}

header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.3rem;
}

.who {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-heading);
}

.tag {
  font-size: 0.75rem;
  border-radius: 4px;
  padding: 0.05rem 0.35rem;
  background: color-mix(in srgb, var(--warning) 22%, transparent);
  color: var(--warning);
}

.body {
  white-space: pre-wrap;
}
</style>
