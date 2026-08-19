<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { computed } from 'vue'
import { useThemeStore } from '@/stores/theme'

const { t } = useI18n()

const theme = useThemeStore()

// The label names the *current* state rather than the next one — a button
// that says "Dark" while showing a light page is ambiguous about whether it
// reports or promises.
const label = computed(
  () =>
    ({ system: t('nav.theme.auto'), light: t('nav.theme.light'), dark: t('nav.theme.dark') })[
      theme.preference
    ],
)
</script>

<template>
  <button
    type="button"
    class="theme-toggle"
    ::title="$t('nav.theme.title', { label })"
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
