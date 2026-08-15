<script setup lang="ts">
import type { Message } from '@/types/helpdesk'

const props = defineProps<{ message: Message }>()

const isNote = props.message.visibility === 'internal'
const fromContact = props.message.author?.kind === 'contact'
</script>

<template>
  <article
    class="panel p-3"
    :class="[
      // An internal note must never be mistaken for something the customer
      // saw, so it gets its own colour and an explicit label rather than a
      // subtle cue.
      isNote ? 'border-amber-500/40 bg-amber-500/5' : '',
      fromContact ? '' : 'ml-6',
    ]"
  >
    <header class="mb-1 flex items-baseline justify-between gap-2">
      <span class="text-sm font-medium text-heading">
        {{ message.author?.name ?? 'Unknown' }}
        <span class="muted font-normal">{{ fromContact ? 'contact' : 'agent' }}</span>
      </span>
      <span v-if="isNote" class="rounded bg-amber-500/20 px-1.5 py-0.5 text-xs text-amber-700">
        internal note
      </span>
    </header>

    <p class="whitespace-pre-wrap">{{ message.body_text }}</p>
  </article>
</template>
