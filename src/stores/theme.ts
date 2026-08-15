import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

/** Follow the OS, or override it in one direction. */
export type ThemePreference = 'system' | 'light' | 'dark'

const STORAGE_KEY = 'helpdesk.theme'

function stored(): ThemePreference {
  const value = localStorage.getItem(STORAGE_KEY)

  return value === 'light' || value === 'dark' ? value : 'system'
}

export const useThemeStore = defineStore('theme', () => {
  const preference = ref<ThemePreference>(stored())

  /**
   * 'system' removes the attribute entirely rather than writing a value,
   * which is what lets the prefers-color-scheme rule in base.css take over
   * again. Writing data-theme="system" would match neither rule and strand
   * the page on the light defaults.
   */
  function apply(): void {
    const root = document.documentElement

    if (preference.value === 'system') {
      root.removeAttribute('data-theme')
    } else {
      root.setAttribute('data-theme', preference.value)
    }

    localStorage.setItem(STORAGE_KEY, preference.value)
  }

  function cycle(): void {
    const order: ThemePreference[] = ['system', 'light', 'dark']
    const next = (order.indexOf(preference.value) + 1) % order.length

    preference.value = order[next] ?? 'system'
  }

  watch(preference, apply, { immediate: true })

  return { preference, cycle }
})
