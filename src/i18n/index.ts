import { createI18n } from 'vue-i18n'
import en from './en'

/**
 * One locale, deliberately.
 *
 * The point of this is extraction, not translation: getting every string out
 * of the templates while there are twenty screens rather than two hundred.
 * Adding a second locale later is then a file and a preference, instead of a
 * sweep through every component.
 *
 * `legacy: false` selects the composition API, so components use `useI18n()`
 * and the global `$t` in templates rather than the Vue 2 style options.
 */
const i18n = createI18n({
  legacy: false,
  // Templates use `$t`, which only exists with this on. It defaults to true in
  // current versions and did not in older ones, so it is set rather than
  // assumed — the failure is every template rendering nothing, which is a lot
  // of confusion for one boolean.
  globalInjection: true,
  locale: 'en',
  fallbackLocale: 'en',
  messages: { en },
  // Nothing to fall back *to* with one locale, so a missing key would only
  // produce console noise on every render. It still shows the key itself in
  // place of the text, which is what makes an omission visible.
  missingWarn: import.meta.env.DEV,
  fallbackWarn: false,
})

export default i18n

/**
 * The one place a locale is chosen.
 *
 * Fixed for now. When agents get a language preference this reads it, and
 * when the contact-facing surfaces arrive they will need their own answer —
 * a tenant's customers are not the same audience as its agents, and the
 * eventual model has three: agent, contact, and a tenant default.
 */
export function resolveLocale(): string {
  return 'en'
}
