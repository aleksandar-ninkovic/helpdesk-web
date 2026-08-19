<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import CannedResponseMenu from '@/components/conversations/CannedResponseMenu.vue'
import { useCannedResponsesStore } from '@/stores/cannedResponses'
import type { CannedResponse } from '@/types/helpdesk'

const props = defineProps<{ conversationId: number }>()
const emit = defineEmits<{ insert: [body: string] }>()

const store = useCannedResponsesStore()

const open = ref(false)
const filter = ref('')
const busy = ref(false)
const failed = ref(false)

onMounted(() => {
  if (store.list.length === 0) {
    void store.load()
  }
})

/**
 * Matches the name and the shortcode, so an agent who remembers "refund" finds
 * it whichever of the two they were thinking of.
 */
const matches = computed(() => {
  const term = filter.value.trim().toLowerCase()

  if (term === '') return store.list

  return store.list.filter(
    (reply) => reply.name.toLowerCase().includes(term) || (reply.shortcode ?? '').includes(term),
  )
})

/**
 * Fetches the rendered text rather than inserting the raw template, so the
 * agent sees the real message before it goes near a customer.
 */
async function choose(reply: CannedResponse): Promise<void> {
  busy.value = true
  failed.value = false

  const body = await store.render(props.conversationId, reply)

  busy.value = false

  if (body === null) {
    failed.value = true

    return
  }

  emit('insert', body)
  open.value = false
  filter.value = ''
}
</script>

<template>
  <div class="picker">
    <!-- Kept alongside the slash command. The shortcut is for agents who
         already know the shortcode; this button is how anyone finds out there
         are saved replies at all. -->
    <button type="button" class="toggle" :aria-expanded="open" @click="open = !open">
      {{ $t('cannedResponses.insert') }}
    </button>

    <div v-if="open" class="anchor">
      <input
        v-model="filter"
        type="search"
        class="input filter"
        :placeholder="$t('cannedResponses.search')"
        :aria-label="$t('cannedResponses.search')"
      />

      <CannedResponseMenu
        :replies="matches"
        :highlighted="-1"
        :busy="busy"
        :failed="failed"
        @choose="choose"
      />
    </div>
  </div>
</template>

<style scoped>
.picker {
  position: relative;
}

.toggle {
  font-size: 0.8125rem;
  padding: 0.3rem 0.5rem;
}

/* Above the composer rather than below: the composer sits at the bottom of the
   pane, so a menu opening downwards would be off-screen. */
.anchor {
  position: absolute;
  bottom: calc(100% + 0.35rem);
  left: 0;
  z-index: 10;
}

.filter {
  width: 22rem;
  max-width: 80vw;
  margin-bottom: 0.35rem;
}
</style>
