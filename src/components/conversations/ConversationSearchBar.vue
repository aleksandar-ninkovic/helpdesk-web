<script setup lang="ts">
import { ref, watch } from 'vue'

const model = defineModel<string>({ required: true })
const emit = defineEmits<{ search: []; clear: [] }>()

const local = ref(model.value)

let timer: ReturnType<typeof setTimeout> | undefined

/*
 * Debounced rather than searching per keystroke: every query is a round trip
 * to the cluster, and the results of a half-typed word are noise anyone would
 * scroll past. 300ms is long enough to finish a word and short enough not to
 * feel like waiting.
 */
watch(local, (value) => {
  clearTimeout(timer)

  timer = setTimeout(() => {
    model.value = value

    if (value.trim() === '') {
      emit('clear')
    } else {
      emit('search')
    }
  }, 300)
})

// Kept in step when the store clears the query itself, e.g. on logout.
watch(model, (value) => {
  if (value !== local.value) {
    local.value = value
  }
})

function clear(): void {
  clearTimeout(timer)
  local.value = ''
  model.value = ''
  emit('clear')
}
</script>

<template>
  <div class="search">
    <!-- The padding lives on the outer element so the field lines up with the
         filter selects below; the inner one is what the clear button is
         positioned against. -->
    <div class="field">
      <input
        v-model="local"
        type="search"
        class="input"
        :placeholder="$t('conversations.search.placeholder')"
        :aria-label="$t('conversations.search.label')"
      />

      <button
        v-if="local !== ''"
        type="button"
        class="clear"
        :aria-label="$t('conversations.search.clear')"
        @click="clear"
      >
        ×
      </button>
    </div>
  </div>
</template>

<style scoped>
/* Matches ConversationFilters, which carries its own padding because the pane
   has none. Without it the field sits flush to both pane edges — clipped on
   the left, and under the pane's right border on the other side. */
.search {
  padding: 0.75rem;
  border-bottom: 1px solid var(--color-border);
}

.field {
  position: relative;
  display: flex;
}

.input {
  width: 100%;
  padding-right: 2rem;
}

/* The global focus ring sits *outside* the control (2px outline, 1px offset).
   That's fine for the selects below, which are narrower than their grid cell,
   but this is the only full-width field in the app — it spans the whole pane,
   so anything painted outward has nowhere to go and crosses into the thread
   pane. Drawing the ring inward instead keeps it just as visible and makes
   overflow impossible rather than merely unlikely. */
.input:focus-visible {
  outline-offset: -1px;
}

/* The browser draws its own clear button inside a search field, which appears
   on hover and behaves differently from ours — a second × with a different
   look and no pointer cursor. Ours is always visible and matches the rest of
   the UI, so the native one goes. type="search" is kept for the semantics and
   for Escape-to-clear. */
.input::-webkit-search-cancel-button,
.input::-webkit-search-decoration {
  -webkit-appearance: none;
  appearance: none;
}

/* Overlaid rather than beside the field, so the row doesn't reflow when the
   button appears and disappears. */
.clear {
  position: absolute;
  right: 0.4rem;
  top: 50%;
  transform: translateY(-50%);
  border: 0;
  background: none;
  padding: 0 0.25rem;
  font-size: 1.1rem;
  line-height: 1;
  color: var(--color-text-dim);
  cursor: pointer;
}

.clear:hover {
  color: var(--color-heading);
}
</style>
