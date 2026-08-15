<script setup lang="ts">
import { computed } from 'vue'
import { useThemeStore } from '@/stores/theme'

const theme = useThemeStore()

// The label names the *current* state rather than the next one — a button
// that says "Dark" while showing a light page is ambiguous about whether it
// reports or promises.
const label = computed(() => ({ system: 'Auto', light: 'Light', dark: 'Dark' })[theme.preference])
</script>

<template>
  <button
    type="button"
    class="theme-toggle"
    :title="`Theme: ${label}. Click to change.`"
    @click="theme.cycle()"
  >
    {{ label }}
  </button>
</template>

<style scoped>
.theme-toggle {
  font-size: 0.8rem;
  padding: 0.25rem 0.6rem;
}
</style>
