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
    <input
      v-model="local"
      type="search"
      class="input"
      placeholder="Search conversations…"
      aria-label="Search conversations"
    />

    <button v-if="local !== ''" type="button" class="clear" aria-label="Clear search" @click="clear">
      ×
    </button>
  </div>
</template>

<style scoped>
.search {
  position: relative;
  display: flex;
}

.input {
  width: 100%;
  padding-right: 2rem;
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
