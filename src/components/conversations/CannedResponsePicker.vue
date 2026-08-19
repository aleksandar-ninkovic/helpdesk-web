<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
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
    (reply) =>
      reply.name.toLowerCase().includes(term) || (reply.shortcode ?? '').includes(term),
  )
})

/**
 * Fetches the rendered text rather than inserting the raw template.
 *
 * The agent sees the real message — greeting filled in, subject substituted —
 * before it goes anywhere near a customer, which is the whole reason
 * rendering happens on the server against this conversation.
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
    <button type="button" class="toggle" :aria-expanded="open" @click="open = !open">
      {{ $t('cannedResponses.insert') }}
    </button>

    <div v-if="open" class="panel panel-menu">
      <input
        v-model="filter"
        type="search"
        class="input filter"
        :placeholder="$t('cannedResponses.search')"
        :aria-label="$t('cannedResponses.search')"
      />

      <p v-if="busy" class="muted empty">{{ $t('cannedResponses.inserting') }}</p>
      <p v-else-if="failed" class="error empty">{{ $t('cannedResponses.failedToRender') }}</p>
      <p v-else-if="matches.length === 0" class="muted empty">{{ $t('cannedResponses.none') }}</p>

      <ul v-else class="replies">
        <li v-for="reply in matches" :key="reply.id">
          <button type="button" class="reply" @click="choose(reply)">
            <span class="name">{{ reply.name }}</span>
            <span v-if="reply.shortcode" class="muted code">/{{ reply.shortcode }}</span>
            <span v-if="!reply.shared" class="muted tag">{{ $t('cannedResponses.mine') }}</span>
          </button>
        </li>
      </ul>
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

/* Above the composer rather than below it: the composer sits at the bottom of
   the pane, so a menu opening downwards would be off-screen. */
.panel-menu {
  position: absolute;
  bottom: calc(100% + 0.35rem);
  left: 0;
  z-index: 10;
  width: 22rem;
  max-width: 80vw;
  padding: 0.5rem;
}

.filter {
  width: 100%;
  margin-bottom: 0.4rem;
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

.reply:hover {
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
