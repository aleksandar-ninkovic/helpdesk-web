<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import api from '@/lib/api'
import AppButton from '@/components/ui/AppButton.vue'
import CannedResponseMenu from '@/components/conversations/CannedResponseMenu.vue'
import CannedResponsePicker from '@/components/conversations/CannedResponsePicker.vue'
import { useTriggerMenu } from '@/composables/useTriggerMenu'
import { useCannedResponsesStore } from '@/stores/cannedResponses'
import type { CannedResponse, MessageVisibility } from '@/types/helpdesk'

const props = defineProps<{ errors: Record<string, string[]>; conversationId: number }>()

const emit = defineEmits<{
  send: [body: string, visibility: MessageVisibility, files: File[]]
}>()

const body = ref('')
const visibility = ref<MessageVisibility>('public')

/**
 * What the inbox will append, already rendered for this conversation.
 *
 * Fetched rather than assembled here: the tokens resolve against the contact,
 * the inbox and the agent, and a second implementation in the browser would be
 * a second thing to keep in step with the renderer.
 */
const signature = ref<string | null>(null)

onMounted(async () => {
  try {
    const { data } = await api.get<{ data: { signature: string | null } }>(
      `/api/conversations/${props.conversationId}/signature`,
    )
    signature.value = data.data.signature
  } catch {
    // A preview is a courtesy: failing to load one must not stop anyone
    // replying.
    signature.value = null
  }
})
const sending = ref(false)
const files = ref<File[]>([])
const fileInput = ref<HTMLInputElement | null>(null)
const textarea = ref<HTMLTextAreaElement | null>(null)

/*
 * Type-ahead on "/". The composable owns trigger detection and token
 * replacement — the reusable half — while the list and what an entry means
 * stay here, because @mentions will want the same machinery with a different
 * character and a different list.
 */
const replies = useCannedResponsesStore()
const slash = useTriggerMenu('/')
const inserting = ref(false)

const suggestions = computed(() => {
  if (!slash.active.value) return []

  const term = slash.query.value.toLowerCase()

  return replies.list
    .filter(
      (reply) => (reply.shortcode ?? '').includes(term) || reply.name.toLowerCase().includes(term),
    )
    .slice(0, 8)
})

// The composable bounds its cursor by however many options are on screen.
watch(suggestions, (list) => slash.setCount(list.length))

function onCaretMoved(): void {
  if (textarea.value) slash.detect(textarea.value)
}

/**
 * Keys are intercepted only while the menu is open.
 *
 * Enter has to keep inserting a newline the rest of the time — an agent who
 * cannot start a paragraph would notice long before they noticed the
 * shortcut.
 */
function onKeydown(event: KeyboardEvent): void {
  if (!slash.active.value || suggestions.value.length === 0) return

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    slash.move(1)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    slash.move(-1)
  } else if (event.key === 'Enter' || event.key === 'Tab') {
    event.preventDefault()
    void chooseSuggestion(suggestions.value[slash.highlighted.value])
  } else if (event.key === 'Escape') {
    event.preventDefault()
    slash.dismiss()
  }
}

async function chooseSuggestion(reply: CannedResponse | undefined): Promise<void> {
  const field = textarea.value

  if (!reply || !field) return

  inserting.value = true

  const rendered = await replies.render(props.conversationId, reply)

  inserting.value = false

  if (rendered === null) {
    slash.dismiss()

    return
  }

  const { value, caret } = slash.replaceToken(field, rendered)

  body.value = value

  // After Vue rewrites the element, or the cursor lands at the end of the
  // text rather than the end of what was just inserted.
  await nextTick()
  field.setSelectionRange(caret, caret)
  field.focus()
}

/** Laravel keys these per index, so any of them means the same thing here. */
const attachmentError = computed(
  () => Object.entries(props.errors).find(([key]) => key.startsWith('attachments'))?.[1][0],
)

/*
 * Held in the component rather than sent on selection. Nothing leaves until
 * the agent presses send, so picking the wrong file costs a click to remove
 * rather than an upload to undo — and a half-composed reply never leaves
 * orphaned objects in the bucket.
 */
function onPick(event: Event): void {
  const picked = (event.target as HTMLInputElement).files

  if (picked) {
    files.value = [...files.value, ...Array.from(picked)]
  }

  // Cleared so picking the same file twice in a row still fires a change.
  if (fileInput.value) fileInput.value.value = ''
}

/**
 * Replaces an empty box, appends to a started one.
 *
 * Overwriting something half-written would lose it; refusing to insert unless
 * empty would make the picker useless once you've typed "Hi". Appending is the
 * behaviour that surprises nobody.
 */
function insertReply(text: string): void {
  body.value = body.value.trim() === '' ? text : `${body.value.trimEnd()}\n\n${text}`
}

function remove(index: number): void {
  files.value = files.value.filter((_, i) => i !== index)
}

/**
 * The parent owns the request, so this only clears on success — a failed send
 * must not throw away what was typed.
 */
function submit(): void {
  if (body.value.trim() === '') return

  sending.value = true
  emit('send', body.value, visibility.value, files.value)
}

/** Called by the parent once the message is actually stored. */
function reset(): void {
  body.value = ''
  files.value = []
  sending.value = false
}

/** Called by the parent when the send failed, so the text survives. */
function finish(): void {
  sending.value = false
}

defineExpose({ reset, finish })
</script>

<template>
  <form class="composer" @submit.prevent="submit">
    <div class="modes">
      <AppButton
        :variant="visibility === 'public' ? 'primary' : 'plain'"
        @click="visibility = 'public'"
      >
        {{ $t('composer.reply') }}
      </AppButton>
      <AppButton
        :variant="visibility === 'internal' ? 'primary' : 'plain'"
        @click="visibility = 'internal'"
      >
        {{ $t('composer.note') }}
      </AppButton>
    </div>

    <div class="field">
      <div v-if="slash.active.value && suggestions.length > 0" class="suggestions">
        <CannedResponseMenu
          :replies="suggestions"
          :highlighted="slash.highlighted.value"
          :busy="inserting"
          @choose="chooseSuggestion"
        />
      </div>

      <textarea
        ref="textarea"
        v-model="body"
        rows="3"
        @input="onCaretMoved"
        @click="onCaretMoved"
        @keyup="onCaretMoved"
        @keydown="onKeydown"
        :placeholder="
          visibility === 'internal'
            ? $t('composer.notePlaceholder')
            : $t('composer.replyPlaceholder')
        "
      ></textarea>
    </div>

    <!-- Shown only for a public reply, because that is the only thing it is
         appended to. An agent who cannot see the sign-off cannot notice it is
         wrong, and it lands in the stored message rather than in a draft. -->
    <p v-if="visibility === 'public' && signature" class="muted signature">
      <span class="label">{{ $t('composer.signature') }}</span>
      <span class="body">{{ signature }}</span>
    </p>

    <p v-if="errors.body" class="error">{{ errors.body[0] }}</p>

    <ul v-if="files.length" class="picked">
      <li v-for="(file, index) in files" :key="index">
        <span class="name">{{ file.name }}</span>
        <button
          type="button"
          class="remove"
          :aria-label="$t('message.attachments.remove', { name: file.name })"
          @click="remove(index)"
        >
          ×
        </button>
      </li>
    </ul>

    <!-- The server reports these per file as attachments.0, attachments.1 and
         so on; showing the first is enough to say what went wrong. -->
    <p v-if="attachmentError" class="error">{{ attachmentError }}</p>

    <div class="actions">
      <CannedResponsePicker :conversation-id="conversationId" @insert="insertReply" />

      <input
        ref="fileInput"
        type="file"
        multiple
        class="file-input"
        :aria-label="$t('message.attachments.label')"
        @change="onPick"
      />
      <AppButton type="submit" variant="primary" :disabled="sending || body.trim() === ''">
        {{
          sending
            ? $t('composer.sending')
            : visibility === 'internal'
              ? $t('composer.addNote')
              : $t('composer.send')
        }}
      </AppButton>
    </div>
  </form>
</template>

<style scoped>
.signature {
  margin: 0.5rem 0 0;
  font-size: 0.8125rem;
  display: flex;
  gap: 0.5rem;
  /* minmax-free because it is a flex row: the label stays put and the body
     takes what is left, wrapping rather than widening the composer. */
  align-items: baseline;
}

.signature .label {
  flex: none;
  color: var(--color-text-muted);
}

.signature .body {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.picked {
  margin: 0.4rem 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.picked li {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.2rem 0.25rem 0.2rem 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  font-size: 0.8125rem;
  max-width: 100%;
}

.picked .name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 14rem;
}

.remove {
  border: 0;
  background: none;
  padding: 0 0.2rem;
  font-size: 1rem;
  line-height: 1;
  color: var(--color-text-dim);
  cursor: pointer;
}

.remove:hover {
  color: var(--color-heading);
}

/* Kept plain rather than restyled into a button: a real file input is what
   gets keyboard and screen-reader behaviour for free, and a prettier custom
   control would have to reimplement all of it. */
.file-input {
  font-size: 0.8125rem;
  border: 0;
  padding: 0;
  background: none;
  max-width: 14rem;
}

.composer {
  border-top: 1px solid var(--color-border);
  padding: 0.75rem;
}

.modes {
  display: flex;
  gap: 0.3rem;
  margin-bottom: 0.5rem;
}

/* Anchors the suggestion menu above the field. */
.field {
  position: relative;
}

.suggestions {
  position: absolute;
  bottom: calc(100% + 0.35rem);
  left: 0;
  z-index: 10;
}

textarea {
  width: 100%;
}

/* The note composer is tinted too, so there is a second cue besides which
   button looks pressed. */
.composer:has(textarea[placeholder^='Note']) /* Anchors the suggestion menu above the field. */
.field {
  position: relative;
}

.suggestions {
  position: absolute;
  bottom: calc(100% + 0.35rem);
  left: 0;
  z-index: 10;
}

textarea {
  background: color-mix(in srgb, var(--warning) 7%, var(--color-background-soft));
}

.actions {
  display: flex;
  /* Centred, because a bare file input is a different height from a button and
     would otherwise stretch-align and sit high. */
  align-items: center;
  gap: 0.75rem;
  justify-content: flex-end;
  margin-top: 0.5rem;
  flex-wrap: wrap;
}
</style>
