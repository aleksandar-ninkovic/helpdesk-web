<script setup lang="ts">
import { ref } from 'vue'
import { API_URL } from '@/lib/api'
import type { Message } from '@/types/helpdesk'

const props = defineProps<{ message: Message }>()

const isNote = props.message.visibility === 'internal'
const fromContact = props.message.author?.kind === 'contact'

// Collapsed rather than discarded: the trimming is a guess, so the quoted text
// stays one click away in case the guess was wrong and something the customer
// wrote ended up in there.
const showQuoted = ref(false)

/*
 * A plain link rather than a fetch: the file is streamed by the API behind the
 * same session cookie, so letting the browser navigate to it gets a real
 * download — with a progress indicator and no need to hold the bytes in
 * memory first.
 */
function downloadUrl(id: number): string {
  return `${API_URL}/api/attachments/${id}`
}

/** Rough on purpose; a row needs a sense of size, not an exact figure. */
function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
</script>

<template>
  <article class="panel bubble" :class="{ note: isNote, outbound: !fromContact }">
    <header>
      <span class="who">
        {{ message.author?.name ?? $t('common.unknown') }}
        <span class="muted">{{ fromContact ? $t('message.contact') : $t('message.agent') }}</span>
      </span>
      <span v-if="isNote" class="tag">{{ $t('message.internalNote') }}</span>
    </header>

    <p class="body">{{ message.body_text }}</p>

    <ul v-if="message.attachments?.length" class="attachments">
      <li v-for="file in message.attachments" :key="file.id">
        <a :href="downloadUrl(file.id)" class="attachment" download>
          {{ file.filename }}
          <span class="muted">{{ fileSize(file.size_bytes) }}</span>
        </a>
      </li>
    </ul>

    <template v-if="message.body_quoted">
      <button
        type="button"
        class="quoted-toggle"
        :aria-expanded="showQuoted"
        @click="showQuoted = !showQuoted"
      >
        {{ showQuoted ? $t('message.quoted.hide') : $t('message.quoted.show') }}
      </button>

      <p v-if="showQuoted" class="body quoted">{{ message.body_quoted }}</p>
    </template>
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

.attachments {
  margin: 0.5rem 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.attachment {
  display: inline-flex;
  gap: 0.4rem;
  align-items: baseline;
  padding: 0.25rem 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  font-size: 0.8125rem;
  color: inherit;
  text-decoration: none;
  /* Long filenames are common and must not push the bubble wider than the
     pane, so they wrap rather than stretch the row. */
  max-width: 100%;
  overflow-wrap: anywhere;
}

.attachment:hover {
  border-color: var(--color-border-hover);
}

/* Deliberately understated: it's a way out of a wrong guess, not an action
   anyone should be drawn towards. */
.quoted-toggle {
  margin-top: 0.5rem;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 0.8125rem;
  color: var(--color-text-dim);
  cursor: pointer;
  text-decoration: underline;
}

.quoted-toggle:hover {
  color: var(--color-heading);
}

/* Set back from the reply so it reads as the older message it is. */
.quoted {
  margin-top: 0.5rem;
  padding-left: 0.7rem;
  border-left: 2px solid var(--color-border);
  color: var(--color-text-dim);
  font-size: 0.9375rem;
}
</style>
