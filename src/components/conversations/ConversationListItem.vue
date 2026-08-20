<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import type { Conversation } from '@/types/helpdesk'

const { t } = useI18n()

const props = defineProps<{
  conversation: Conversation
  selected: boolean
}>()

const MAX_ROW_TAGS = 3

const shownTags = computed(() => (props.conversation.tags ?? []).slice(0, MAX_ROW_TAGS))
const hiddenTagCount = computed(() =>
  Math.max((props.conversation.tags?.length ?? 0) - MAX_ROW_TAGS, 0),
)

/** Short relative time; enough for a list, not worth a date library. */
function when(iso: string | null): string {
  if (!iso) return ''

  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000)

  if (minutes < 1) return t('conversations.time.justNow')
  if (minutes < 60) return t('conversations.time.minutes', { count: minutes })
  if (minutes < 60 * 24) return t('conversations.time.hours', { count: Math.round(minutes / 60) })

  return t('conversations.time.days', { count: Math.round(minutes / 1440) })
}
</script>

<template>
  <RouterLink
    :to="{ name: 'conversation', params: { id: conversation.id } }"
    class="row"
    :class="{ selected }"
  >
    <div class="line">
      <span class="subject">{{ conversation.subject ?? $t('conversations.noSubject') }}</span>
      <span class="muted when">{{ when(conversation.last_message_at) }}</span>
    </div>

    <div class="muted line">
      <span class="subject">
        {{
          conversation.contact?.name ??
          conversation.contact?.email ??
          $t('conversations.unknownContact')
        }}
        <template v-if="conversation.inbox"> · {{ conversation.inbox.name }}</template>
      </span>
    </div>

    <!-- Only on search results. The API escapes the message text and adds the
         <mark> itself, so this cannot render markup a sender wrote. -->
    <p v-if="conversation.search_snippet" class="snippet" v-html="conversation.search_snippet" />

    <div class="badges">
      <StatusBadge :status="conversation.status" />
      <StatusBadge v-if="conversation.priority !== 'normal'" :priority="conversation.priority" />
      <span v-if="conversation.assignee?.name" class="muted">
        → {{ conversation.assignee.name }}
      </span>

      <!-- Capped, and the overflow counted rather than wrapped. A row is a
           scannable index: three tags say what this is about, ten push the
           subject off the screen and say less. -->
      <span v-for="tag in shownTags" :key="tag.id" class="row-tag">{{ tag.name }}</span>
      <span v-if="hiddenTagCount" class="muted more">+{{ hiddenTagCount }}</span>
    </div>
  </RouterLink>
</template>

<style scoped>
/* Same tint as the picker's chips, so a tag looks like a tag wherever it is. */
.row-tag {
  font-size: 0.7rem;
  padding: 0.05rem 0.35rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--brand) 16%, transparent);
  border: 1px solid color-mix(in srgb, var(--brand) 32%, transparent);
  color: var(--color-heading);
  max-width: 8rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.more {
  font-size: 0.7rem;
}

.snippet {
  margin: 0.15rem 0 0;
  font-size: 0.8125rem;
  color: var(--color-text-dim);
  /* One line: the row is a scannable index, not a preview pane. */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Deep, because the <mark> arrives through v-html and so carries no scope
   attribute of its own. */
.snippet :deep(mark) {
  background: color-mix(in srgb, var(--brand) 28%, transparent);
  color: inherit;
  border-radius: 2px;
  padding: 0 0.1rem;
}

.row {
  display: block;
  padding: 0.7rem 1rem;
  border-bottom: 1px solid var(--color-border);
  color: inherit;
  text-decoration: none;
}

.row:hover {
  background: var(--color-background-soft);
  text-decoration: none;
}

.row.selected {
  background: var(--color-background-mute);
}

.line {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
}

/* Long subjects and contact names must not push the timestamp off the row. */
.subject {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--color-heading);
}

.muted .subject {
  color: inherit;
}

.when {
  flex-shrink: 0;
}

.badges {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  margin-top: 0.25rem;
}
</style>
