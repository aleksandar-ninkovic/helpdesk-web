/* eslint-disable @typescript-eslint/no-explicit-any */
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en'

/**
 * Mounts a component with the plugins it expects to exist.
 *
 * Loosely typed on purpose. Threading Vue Test Utils' generics through a
 * wrapper buys nothing here — the assertions are on rendered output, not on
 * the wrapper's type — and fighting them would make the helper harder to read
 * than the tests using it.
 *
 * Real messages rather than a stub returning the key: a component that renders
 * a message vue-i18n cannot compile throws during render, which is a failure
 * worth catching here. It took two screens down once and nothing else noticed.
 */
export function mountWith(component: any, options: any = {}) {
  return mount(component, {
    ...options,
    global: {
      ...options.global,
      plugins: [
        createPinia(),
        createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en } }),
        ...(options.global?.plugins ?? []),
      ],
      stubs: {
        // Renders its slot rather than swallowing it. `RouterLink: true` emits
        // an empty placeholder, which makes any component whose root is a link
        // — the conversation row, for one — appear to render nothing at all.
        RouterLink: { template: '<a><slot /></a>' },
        ...options.global?.stubs,
      },
    },
  })
}

/** Lets a click's promise chain settle before asserting on what it did. */
export async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0))
}
