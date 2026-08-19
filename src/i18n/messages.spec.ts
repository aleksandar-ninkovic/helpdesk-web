import { describe, expect, it } from 'vitest'
import { createI18n } from 'vue-i18n'
import en from './en'

/**
 * Every message has to survive vue-i18n's compiler.
 *
 * Messages are compiled lazily, the first time one is rendered — so a message
 * the compiler rejects doesn't fail at startup or at build time. It throws
 * during render, which takes down the component and everything under it. That
 * is how two email placeholders containing a bare "@" — read as vue-i18n's
 * linked-message syntax — blanked the entire Inboxes and Invitations screens
 * while every other screen looked fine.
 *
 * Nothing else catches this: it type-checks, it lints, and it builds. Only
 * rendering the string reveals it, which is why every one is rendered here.
 */

type Messages = { [key: string]: string | Messages }

/** Every leaf key path, e.g. "admin.inboxes.addressPlaceholder". */
function paths(messages: Messages, prefix = ''): string[] {
  return Object.entries(messages).flatMap(([key, value]) => {
    const path = prefix === '' ? key : `${prefix}.${key}`

    return typeof value === 'string' ? [path] : paths(value, path)
  })
}

describe('en messages', () => {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  const t = i18n.global.t as (key: string, named?: Record<string, unknown>) => string
  const keys = paths(en as Messages)

  it('has messages to check', () => {
    // Guards the loop below: a walk that silently found nothing would pass
    // every assertion and prove nothing.
    expect(keys.length).toBeGreaterThan(50)
  })

  it.each(keys)('%s compiles and renders', (key) => {
    // A count is passed to every message; the ones without a placeholder
    // ignore it, and the ones with it would otherwise render the raw token.
    expect(() => t(key, { count: 1, name: 'x', label: 'x', tenant: 'x' })).not.toThrow()
  })

  it('renders no message as its own key', () => {
    // vue-i18n falls back to the key when one is missing, so a typo shows the
    // path on screen instead of failing. Any message equal to its key is
    // either missing or, less likely, a genuinely unhelpful string.
    const echoed = keys.filter((key) => t(key) === key)

    expect(echoed).toEqual([])
  })
})
