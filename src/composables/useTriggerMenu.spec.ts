import { describe, expect, it } from 'vitest'
import { useTriggerMenu, type TextField } from '@/composables/useTriggerMenu'

/** A textarea, minus the DOM. Caret defaults to the end of the text. */
function field(value: string, caret = value.length): TextField {
  return { value, selectionStart: caret, setSelectionRange: () => {} }
}

describe('useTriggerMenu', () => {
  it('opens on a trigger at the start of the text', () => {
    const menu = useTriggerMenu('/')

    menu.detect(field('/ref'))

    expect(menu.active.value).toBe(true)
    expect(menu.query.value).toBe('ref')
  })

  it('opens after a space', () => {
    const menu = useTriggerMenu('/')

    menu.detect(field('Hello /ref'))

    expect(menu.active.value).toBe(true)
    expect(menu.query.value).toBe('ref')
  })

  it('opens at the start of a later line', () => {
    const menu = useTriggerMenu('/')

    menu.detect(field('Hello\n/ref'))

    expect(menu.active.value).toBe(true)
  })

  it('ignores a slash inside a word', () => {
    const menu = useTriggerMenu('/')

    // Without this guard, every URL and every "24/7" opens the menu.
    menu.detect(field('we are open 24/7'))

    expect(menu.active.value).toBe(false)
  })

  it('ignores a slash in a url', () => {
    const menu = useTriggerMenu('/')

    menu.detect(field('see https://example.com/refunds'))

    expect(menu.active.value).toBe(false)
  })

  it('closes once the token contains a space', () => {
    const menu = useTriggerMenu('/')

    menu.detect(field('/ref'))
    expect(menu.active.value).toBe(true)

    // The agent moved on and is writing prose.
    menu.detect(field('/ref and then'))
    expect(menu.active.value).toBe(false)
  })

  it('closes when the token grows implausibly long', () => {
    const menu = useTriggerMenu('/', { maxQuery: 5 })

    menu.detect(field('/abcdefgh'))

    // A slash typed and never followed by a space would otherwise leave the
    // menu open for the rest of the message.
    expect(menu.active.value).toBe(false)
  })

  it('reads the token at the caret, not at the end of the text', () => {
    const menu = useTriggerMenu('/')

    // Caret sits just after "/ref", with more text beyond it.
    menu.detect(field('/ref trailing words', 4))

    expect(menu.active.value).toBe(true)
    expect(menu.query.value).toBe('ref')
  })

  it('wraps the highlight in both directions', () => {
    const menu = useTriggerMenu('/')
    menu.setCount(3)

    menu.move(-1)
    expect(menu.highlighted.value).toBe(2)

    menu.move(1)
    expect(menu.highlighted.value).toBe(0)
  })

  it('pulls the highlight back when the list shrinks under it', () => {
    const menu = useTriggerMenu('/')
    menu.setCount(5)
    menu.move(4)
    expect(menu.highlighted.value).toBe(4)

    // Typing another character narrows the matches; the cursor must not be
    // left pointing past the end.
    menu.setCount(2)
    expect(menu.highlighted.value).toBe(0)
  })

  it('replaces the trigger and its token, and reports where the caret goes', () => {
    const menu = useTriggerMenu('/')
    const target = field('Hi /ref')

    menu.detect(target)
    const { value, caret } = menu.replaceToken(target, 'Refunds take five days.')

    expect(value).toBe('Hi Refunds take five days.')
    expect(caret).toBe(value.length)
  })

  it('keeps whatever followed the caret', () => {
    const menu = useTriggerMenu('/')
    const target = field('Hi /ref — regards', 7)

    menu.detect(target)
    const { value, caret } = menu.replaceToken(target, 'Refunds take five days.')

    expect(value).toBe('Hi Refunds take five days. — regards')
    // The caret lands after the insertion, not at the end of the message.
    expect(caret).toBe('Hi Refunds take five days.'.length)
  })

  it('closes after replacing', () => {
    const menu = useTriggerMenu('/')
    const target = field('/ref')

    menu.detect(target)
    menu.replaceToken(target, 'text')

    expect(menu.active.value).toBe(false)
  })

  it('changes nothing when it is not open', () => {
    const menu = useTriggerMenu('/')
    const target = field('plain text')

    expect(menu.replaceToken(target, 'ignored').value).toBe('plain text')
  })

  describe('after an explicit dismissal', () => {
    it('stays closed while the same token is still there', () => {
      const menu = useTriggerMenu('/')

      menu.detect(field('/ref'))
      menu.dismiss()

      // The next keystroke fires detection again. Without a memory of the
      // dismissal it reopens over the same token, and Escape appears to do
      // nothing at all.
      menu.detect(field('/ref'))

      expect(menu.active.value).toBe(false)
    })

    it('stays closed as the same token is typed further', () => {
      const menu = useTriggerMenu('/')

      menu.detect(field('/re'))
      menu.dismiss()
      menu.detect(field('/ref'))

      expect(menu.active.value).toBe(false)
    })

    it('opens again for a trigger somewhere else', () => {
      const menu = useTriggerMenu('/')

      menu.detect(field('/ref'))
      menu.dismiss()

      // A new trigger later in the message is a new intention, and the
      // earlier dismissal has nothing to say about it.
      menu.detect(field('/ref no thanks /del'))

      expect(menu.active.value).toBe(true)
      expect(menu.query.value).toBe('del')
    })

    it('opens again once the dismissed trigger is deleted and retyped', () => {
      const menu = useTriggerMenu('/')

      menu.detect(field('Hi /ref'))
      menu.dismiss()

      menu.detect(field('Hi '))
      menu.detect(field('Hi /ref'))

      // Same position, but the trigger went away in between — which is the
      // user starting over rather than ignoring their own dismissal.
      expect(menu.active.value).toBe(true)
    })

    it('does not suppress anything when it closes on its own', () => {
      const menu = useTriggerMenu('/')

      menu.detect(field('/ref'))
      // A space closes it, but that is not the user dismissing it.
      menu.detect(field('/ref '))
      expect(menu.active.value).toBe(false)

      menu.detect(field('/ref'))
      expect(menu.active.value).toBe(true)
    })
  })

  describe('a multi-character trigger', () => {
    it('opens on "{{" and reads the token after it', () => {
      const menu = useTriggerMenu('{{', { requireBoundary: false })

      menu.detect(field('Hi {{cont'))

      expect(menu.active.value).toBe(true)
      expect(menu.query.value).toBe('cont')
    })

    it('opens even when it follows a quote rather than a space', () => {
      const menu = useTriggerMenu('{{', { requireBoundary: false })

      // The boundary rule exists to keep "/" out of URLs. "{{" is
      // unambiguous, and in a template it often follows a bracket or a quote.
      menu.detect(field('about "{{conv'))

      expect(menu.active.value).toBe(true)
    })

    it('still respects the boundary rule when it is left on', () => {
      const menu = useTriggerMenu('{{')

      menu.detect(field('about "{{conv'))

      expect(menu.active.value).toBe(false)
    })

    it('replaces the trigger and token with a whole placeholder', () => {
      const menu = useTriggerMenu('{{', { requireBoundary: false })
      const target = field('Hi {{cont')

      menu.detect(target)
      const { value } = menu.replaceToken(target, '{{contact.first_name}}')

      // The closing braces come with it; a half-written placeholder renders
      // as nothing.
      expect(value).toBe('Hi {{contact.first_name}}')
    })

    it('keeps a dotted token in one piece', () => {
      const menu = useTriggerMenu('{{', { requireBoundary: false })

      menu.detect(field('{{contact.fir'))

      // Dots are part of the name, so only whitespace ends the token.
      expect(menu.query.value).toBe('contact.fir')
    })
  })

  it('works with a different trigger character', () => {
    // The point of the composable: @mentions are this with another character
    // and another list.
    const menu = useTriggerMenu('@')

    menu.detect(field('cc @mar'))

    expect(menu.active.value).toBe(true)
    expect(menu.query.value).toBe('mar')
  })
})
