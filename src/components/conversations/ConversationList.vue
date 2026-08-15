<script setup lang="ts">
import ConversationListItem from './ConversationListItem.vue'
import type { Conversation } from '@/types/helpdesk'

defineProps<{
  conversations: Conversation[]
  loading: boolean
  selectedId: number | null
}>()
</script>

<template>
  <div class="list">
    <p v-if="loading" class="muted empty">Loading…</p>

    <p v-else-if="conversations.length === 0" class="muted empty">
      Nothing here. Try widening the filters.
    </p>

    <ConversationListItem
      v-for="conversation in conversations"
      v-else
      :key="conversation.id"
      :conversation="conversation"
      :selected="conversation.id === selectedId"
    />
  </div>
</template>

<style scoped>
.list {
  overflow-y: auto;
}

.empty {
  padding: 1rem;
}
</style>
