<script setup lang="ts">
import MessageBubble from './MessageBubble.vue'
import type { Conversation } from '@/types/helpdesk'

defineProps<{ conversation: Conversation }>()
</script>

<template>
  <div class="flex flex-col gap-3 overflow-y-auto p-4">
    <header>
      <h2 class="text-lg font-medium text-heading">
        {{ conversation.subject ?? '(no subject)' }}
      </h2>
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
