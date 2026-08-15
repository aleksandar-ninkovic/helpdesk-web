<script setup lang="ts">
import { ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import type { MessageVisibility } from '@/types/helpdesk'

defineProps<{ errors: Record<string, string[]> }>()

const emit = defineEmits<{ send: [body: string, visibility: MessageVisibility] }>()

const body = ref('')
const visibility = ref<MessageVisibility>('public')
const sending = ref(false)

/**
 * The parent owns the request, so this only clears on success — a failed send
 * must not throw away what was typed.
 */
function submit(): void {
  if (body.value.trim() === '') return

  sending.value = true
  emit('send', body.value, visibility.value)
}

/** Called by the parent once the message is actually stored. */
function reset(): void {
  body.value = ''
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
        Reply
      </AppButton>
      <AppButton
        :variant="visibility === 'internal' ? 'primary' : 'plain'"
        @click="visibility = 'internal'"
      >
        Internal note
      </AppButton>
    </div>

    <textarea
      v-model="body"
      rows="3"
      :placeholder="visibility === 'internal' ? 'Note for colleagues…' : 'Reply to the contact…'"
    ></textarea>

    <p v-if="errors.body" class="error">{{ errors.body[0] }}</p>

    <div class="actions">
      <AppButton type="submit" variant="primary" :disabled="sending || body.trim() === ''">
        {{ sending ? 'Sending…' : visibility === 'internal' ? 'Add note' : 'Send reply' }}
      </AppButton>
    </div>
  </form>
</template>

<style scoped>
.composer {
  border-top: 1px solid var(--color-border);
  padding: 0.75rem;
}

.modes {
  display: flex;
  gap: 0.3rem;
  margin-bottom: 0.5rem;
}

textarea {
  width: 100%;
}

/* The note composer is tinted too, so there is a second cue besides which
   button looks pressed. */
.composer:has(textarea[placeholder^='Note']) textarea {
  background: color-mix(in srgb, var(--warning) 7%, var(--color-background-soft));
}

.actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 0.5rem;
}
</style>
