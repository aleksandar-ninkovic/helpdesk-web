<script setup lang="ts">
import MessageBubble from './MessageBubble.vue'
import type { Conversation } from '@/types/helpdesk'

defineProps<{ conversation: Conversation }>()
</script>

<template>
  <div class="thread">
    <header>
      <h2>{{ conversation.subject ?? '(no subject)' }}</h2>
      <p class="muted">
        {{ conversation.contact?.name ?? conversation.contact?.email }}
        <template v-if="conversation.inbox"> · {{ conversation.inbox.name }}</template>
      </p>
    </header>

    <MessageBubble
      v-for="message in conversation.messages ?? []"
      :key="message.id"
      :message="message"
    />
  </div>
</template>

<style scoped>
.thread {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem;
  overflow-y: auto;
}
</style>
