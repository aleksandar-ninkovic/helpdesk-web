<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useAuthStore } from '@/stores/auth'
import { useCannedResponsesStore } from '@/stores/cannedResponses'
import { useTriggerMenu } from '@/composables/useTriggerMenu'
import type { CannedResponse } from '@/types/helpdesk'

const store = useCannedResponsesStore()
const auth = useAuthStore()

const canShare = computed(() => auth.user?.role === 'admin' || auth.user?.role === 'owner')

/** Admins can ask for everyone's, in order to promote the good ones. */
const showAll = ref(false)

const editing = ref<CannedResponse | null>(null)
const creating = ref(false)
const form = ref({ name: '', body: '', shortcode: '', shared: false })
const saving = ref(false)

const bodyField = ref<HTMLTextAreaElement | null>(null)

/*
 * The same type-ahead as the composer, with "{{" as the trigger and the
 * placeholder list instead of saved replies. The boundary rule is off here:
 * "{{" is unambiguous and frequently follows a quote or a bracket rather than
 * a space, whereas a lone "/" needed the guard to stay out of URLs.
 */
const braces = useTriggerMenu('{{', { requireBoundary: false })

const tokenMatches = computed(() => {
  if (!braces.active.value) return []

  const term = braces.query.value.toLowerCase()

  return store.placeholders.filter((token) => token.includes(term)).slice(0, 8)
})

watch(tokenMatches, (list) => braces.setCount(list.length))

function onBodyCaretMoved(): void {
  if (bodyField.value) braces.detect(bodyField.value)
}

function onBodyKeydown(event: KeyboardEvent): void {
  if (!braces.active.value || tokenMatches.value.length === 0) return

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    braces.move(1)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    braces.move(-1)
  } else if (event.key === 'Enter' || event.key === 'Tab') {
    event.preventDefault()
    void insertToken(tokenMatches.value[braces.highlighted.value])
  } else if (event.key === 'Escape') {
    event.preventDefault()
    braces.dismiss()
  }
}

async function insertToken(token: string | undefined): Promise<void> {
  const element = bodyField.value

  if (!token || !element) return

  // The closing braces come with it: nobody wants to type "}}" themselves,
  // and a half-written placeholder renders as nothing.
  const { value, caret } = braces.replaceToken(element, `{{${token}}}`)

  form.value.body = value

  await nextTick()
  element.setSelectionRange(caret, caret)
  element.focus()
}

onMounted(() => {
  void store.load(showAll.value)
  void store.loadPlaceholders()
})

function startCreate(): void {
  creating.value = true
  editing.value = null
  form.value = { name: '', body: '', shortcode: '', shared: false }
}

function startEdit(reply: CannedResponse): void {
  creating.value = false
  editing.value = reply
  form.value = {
    name: reply.name,
    body: reply.body,
    shortcode: reply.shortcode ?? '',
    shared: reply.shared,
  }
}

function cancel(): void {
  creating.value = false
  editing.value = null
  store.errors = {}
}

async function submit(): Promise<void> {
  saving.value = true

  const ok = await store.save(
    {
      name: form.value.name,
      body: form.value.body,
      shortcode: form.value.shortcode.trim() === '' ? null : form.value.shortcode.trim(),
      shared: form.value.shared,
    },
    editing.value ?? undefined,
    showAll.value,
  )

  saving.value = false

  if (ok) cancel()
}

async function toggleAll(): Promise<void> {
  showAll.value = !showAll.value
  await store.load(showAll.value)
}
</script>

<template>
  <div>
    <main class="admin-page">
      <h1>{{ $t('cannedResponses.title') }}</h1>

      <div class="bar">
        <AppButton variant="primary" @click="startCreate">{{
          $t('cannedResponses.add')
        }}</AppButton>

        <label v-if="canShare" class="all">
          <input type="checkbox" :checked="showAll" @change="toggleAll" />
          {{ $t('cannedResponses.showAll') }}
        </label>
      </div>

      <p v-if="store.errors.general" class="error">{{ store.errors.general[0] }}</p>

      <form v-if="creating || editing" class="panel editor" @submit.prevent="submit">
        <label>
          {{ $t('cannedResponses.name') }}
          <input v-model="form.name" type="text" required />
        </label>
        <p v-if="store.errors.name" class="error">{{ store.errors.name[0] }}</p>

        <label>
          {{ $t('cannedResponses.shortcode') }}
          <input v-model="form.shortcode" type="text" />
        </label>
        <p class="muted hint">{{ $t('cannedResponses.shortcodeHint') }}</p>
        <p v-if="store.errors.shortcode" class="error">{{ store.errors.shortcode[0] }}</p>

        <label class="body-field">
          {{ $t('cannedResponses.body') }}

          <span v-if="braces.active.value && tokenMatches.length > 0" class="tokens panel">
            <button
              v-for="(token, index) in tokenMatches"
              :key="token"
              type="button"
              class="token"
              :class="{ active: index === braces.highlighted.value }"
              @click="insertToken(token)"
            >
              {{ token }}
            </button>
          </span>

          <textarea
            ref="bodyField"
            v-model="form.body"
            rows="5"
            required
            @input="onBodyCaretMoved"
            @click="onBodyCaretMoved"
            @keyup="onBodyCaretMoved"
            @keydown="onBodyKeydown"
          ></textarea>
        </label>
        <p class="muted hint">{{ $t('cannedResponses.bodyHint', { trigger: '{{' }) }}</p>
        <p v-if="store.errors.body" class="error">{{ store.errors.body[0] }}</p>

        <label v-if="canShare" class="shared">
          <input v-model="form.shared" type="checkbox" />
          {{ $t('cannedResponses.makeShared') }}
        </label>

        <div class="editor-actions">
          <AppButton type="submit" variant="primary" :disabled="saving">
            {{ saving ? $t('common.saving') : $t('common.save') }}
          </AppButton>
          <AppButton @click="cancel">{{ $t('common.cancel') }}</AppButton>
        </div>
      </form>

      <p v-if="store.loading" class="muted">{{ $t('common.loading') }}</p>
      <p v-else-if="store.list.length === 0" class="muted">{{ $t('cannedResponses.none') }}</p>

      <ul v-else class="replies">
        <li v-for="reply in store.list" :key="reply.id" class="panel">
          <div class="head">
            <span class="name">{{ reply.name }}</span>
            <span v-if="reply.shortcode" class="muted code">/{{ reply.shortcode }}</span>
            <span class="muted tag">
              {{
                reply.shared
                  ? $t('cannedResponses.shared')
                  : reply.owner_name
                    ? $t('cannedResponses.ownedBy', { name: reply.owner_name })
                    : $t('cannedResponses.mine')
              }}
            </span>
          </div>

          <p class="body">{{ reply.body }}</p>

          <div class="row-actions">
            <button v-if="reply.editable" type="button" @click="startEdit(reply)">
              {{ $t('cannedResponses.edit') }}
            </button>
            <button v-if="reply.promotable" type="button" @click="store.promote(reply, showAll)">
              {{ $t('cannedResponses.promote') }}
            </button>
            <button v-if="reply.editable" type="button" @click="store.remove(reply, showAll)">
              {{ $t('cannedResponses.delete') }}
            </button>
          </div>
        </li>
      </ul>
    </main>
  </div>
</template>

<style scoped>
.bar {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin: 1rem 0;
}

.all,
.shared {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.875rem;
}

.editor {
  padding: 1rem;
  margin-bottom: 1.25rem;
  display: grid;
  gap: 0.5rem;
}

.editor input[type='text'],
.editor textarea {
  width: 100%;
  display: block;
  margin-top: 0.25rem;
}

.body-field {
  position: relative;
  display: block;
}

/* Below the field rather than above: this form sits near the top of the page,
   so there is room underneath and none above. */
.tokens {
  position: absolute;
  top: calc(100% + 0.2rem);
  left: 0;
  z-index: 10;
  display: flex;
  flex-direction: column;
  padding: 0.3rem;
  min-width: 16rem;
}

.token {
  border: 0;
  background: none;
  text-align: left;
  padding: 0.3rem 0.4rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.8125rem;
  font-family: inherit;
}

.token:hover,
.token.active {
  background: var(--color-background-mute);
}

.hint {
  font-size: 0.75rem;
  margin: 0;
  /* Long enough to wrap on a narrow pane rather than widen the form. */
  overflow-wrap: anywhere;
}

.editor-actions {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.25rem;
}

.replies {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 0.6rem;
}

.replies > li {
  padding: 0.7rem 0.9rem;
}

.head {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
}

.name {
  font-weight: 500;
}

.code,
.tag {
  font-size: 0.75rem;
}

.tag {
  margin-left: auto;
}

.body {
  margin: 0.35rem 0 0.5rem;
  white-space: pre-wrap;
  font-size: 0.875rem;
  color: var(--color-text-dim);
}

.row-actions {
  display: flex;
  gap: 0.75rem;
}

.row-actions button {
  border: 0;
  background: none;
  padding: 0;
  font-size: 0.8125rem;
  color: var(--color-text-dim);
  cursor: pointer;
  text-decoration: underline;
}

.row-actions button:hover {
  color: var(--color-heading);
}
</style>
