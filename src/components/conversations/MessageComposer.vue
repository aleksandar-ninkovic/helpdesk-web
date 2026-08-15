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
async function submit(): Promise<void> {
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
  <form class="border-t border-line p-3" @submit.prevent="submit">
    <div class="mb-2 flex gap-1">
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
      class="field"
      :placeholder="visibility === 'internal' ? 'Note for colleagues…' : 'Reply to the contact…'"
    ></textarea>

    <p v-if="errors.body" class="mt-1 text-sm text-danger">{{ errors.body[0] }}</p>

    <div class="mt-2 flex justify-end">
      <AppButton type="submit" variant="primary" :disabled="sending || body.trim() === ''">
        {{ sending ? 'Sending…' : visibility === 'internal' ? 'Add note' : 'Send reply' }}
      </AppButton>
    </div>
  </form>
</template>
