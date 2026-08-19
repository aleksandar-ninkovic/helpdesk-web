<script setup lang="ts">
import type { CannedResponse } from '@/types/helpdesk'

/**
 * The list of replies, with no opinion about why it is open.
 *
 * Shared by the button picker and the slash-command menu so the two can't
 * drift into looking or behaving differently — which they would, being the
 * same list rendered twice.
 */
defineProps<{
  replies: CannedResponse[]
  /** Index the keyboard is on, or -1 when the menu is mouse-driven. */
  highlighted: number
  busy?: boolean
  failed?: boolean
}>()

defineEmits<{ choose: [reply: CannedResponse] }>()
</script>

<template>
  <div class="menu panel">
    <p v-if="busy" class="muted empty">{{ $t('cannedResponses.inserting') }}</p>
    <p v-else-if="failed" class="error empty">{{ $t('cannedResponses.failedToRender') }}</p>
    <p v-else-if="replies.length === 0" class="muted empty">{{ $t('cannedResponses.none') }}</p>

    <ul v-else class="replies">
      <li v-for="(reply, index) in replies" :key="reply.id">
        <button
          type="button"
          class="reply"
          :class="{ active: index === highlighted }"
          @click="$emit('choose', reply)"
        >
          <span class="name">{{ reply.name }}</span>
          <span v-if="reply.shortcode" class="muted code">/{{ reply.shortcode }}</span>
          <span v-if="!reply.shared" class="muted tag">{{ $t('cannedResponses.mine') }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.menu {
  width: 22rem;
  max-width: 80vw;
  padding: 0.4rem;
}

.empty {
  margin: 0.4rem 0.25rem;
  font-size: 0.8125rem;
}

.replies {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 15rem;
  overflow-y: auto;
}

.reply {
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
  width: 100%;
  text-align: left;
  border: 0;
  background: none;
  padding: 0.35rem 0.4rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.875rem;
}

.reply:hover,
/* Keyboard selection uses the same treatment as hover, so moving between the
   two doesn't look like two different kinds of selection. */
.reply.active {
  background: var(--color-background-mute);
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.code,
.tag {
  font-size: 0.75rem;
  flex-shrink: 0;
}

.tag {
  margin-left: auto;
}
</style>
