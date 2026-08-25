<script setup lang="ts">
import { ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useConversationsStore } from '@/stores/conversations'
import type { Conversation } from '@/types/helpdesk'

const emit = defineEmits<{ merged: [winnerId: number] }>()

const conversations = useConversationsStore()

/**
 * Which sibling the agent is being asked to confirm, if any.
 *
 * Merging moves messages out of the open thread and cannot be undone from
 * here, so it asks first — one click away from a destructive-looking action is
 * the least this warrants.
 */
const confirming = ref<Conversation | null>(null)
const merging = ref(false)

async function merge(winner: Conversation): Promise<void> {
  merging.value = true

  const survivor = await conversations.mergeInto(winner.id)

  merging.value = false
  confirming.value = null

  // The caller navigates. After this the open conversation is a tombstone
  // holding no messages, so staying on it would show an empty thread.
  if (survivor) emit('merged', survivor.id)
}
</script>

<template>
  <aside v-if="conversations.siblings.length" class="related">
    <p class="muted heading">
      {{ $t('conversations.related.heading', conversations.siblings.length) }}
    </p>

    <ul class="list">
      <li v-for="sibling in conversations.siblings" :key="sibling.id">
        <RouterLink :to="{ name: 'conversation', params: { id: sibling.id } }" class="subject">
          {{ sibling.subject || $t('conversations.noSubject') }}
        </RouterLink>

        <template v-if="confirming?.id === sibling.id">
          <span class="muted warn">{{ $t('conversations.related.confirm') }}</span>
          <AppButton variant="primary" :disabled="merging" @click="merge(sibling)">
            {{ merging ? $t('conversations.related.merging') : $t('conversations.related.yes') }}
          </AppButton>
          <AppButton :disabled="merging" @click="confirming = null">
            {{ $t('common.cancel') }}
          </AppButton>
        </template>

        <button v-else type="button" class="link" @click="confirming = sibling">
          {{ $t('conversations.related.merge') }}
        </button>
      </li>
    </ul>

    <p v-if="conversations.errors.general" class="error">
      {{ conversations.errors.general[0] }}
    </p>
  </aside>
</template>

<style scoped>
.related {
  border: 1px solid var(--color-border);
  border-radius: 6px;
  padding: 0.6rem 0.9rem;
  margin-bottom: 0.75rem;
  background: var(--color-background-soft);
}

.heading {
  margin: 0 0 0.4rem;
  font-size: 0.8125rem;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.list li {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.5rem;
  font-size: 0.875rem;
}

/* minmax-free: the subject takes the row and the controls stay put, wrapping
   underneath rather than pushing the pane wider. */
.subject {
  flex: 1 1 12rem;
  min-width: 0;
  overflow-wrap: anywhere;
}

.warn {
  font-size: 0.8125rem;
}

.link {
  border: 0;
  background: none;
  padding: 0;
  font-size: 0.8125rem;
  color: var(--color-text-dim);
  cursor: pointer;
  text-decoration: underline;
}

.link:hover {
  color: var(--color-heading);
}
</style>
