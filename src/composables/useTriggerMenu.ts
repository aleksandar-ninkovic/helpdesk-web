import { computed, ref } from 'vue'

/**
 * The parts of a textarea this needs, so the logic can be tested without one.
 */
export interface TextField {
  value: string
  selectionStart: number | null
  setSelectionRange(start: number, end: number): void
}

/**
 * Type-ahead in a plain textarea: a trigger character, a token after it, and a
 * menu that replaces the token with something else.
 *
 * Written against a trigger character rather than for saved replies
 * specifically, because the same machinery is what @mentions in internal notes
 * will need — and what AI suggested replies will insert through. Same effort
 * now; the second use becomes a list and a character rather than a second
 * implementation that behaves subtly differently from this one.
 *
 * Deliberately does not position anything near the caret. A textarea reports a
 * character offset and no pixel coordinates, so anchoring to the cursor means
 * mirroring the field into a hidden element and measuring it — eighty lines of
 * duplicated styling that breaks on scroll, wrapping and font changes. The
 * menu opens above the composer instead, which costs a couple of centimetres
 * of travel and removes the entire problem.
 */
export function useTriggerMenu(
  trigger: string,
  options: { maxQuery?: number; requireBoundary?: boolean } = {},
) {
  const maxQuery = options.maxQuery ?? 40

  /**
   * Whether the trigger must start a line or follow a space.
   *
   * On for a single character like "/", where every URL and every "24/7"
   * would otherwise open the menu. Off for something unambiguous like "{{",
   * which nobody types by accident and which often follows a quote or a
   * bracket rather than a space.
   */
  const requireBoundary = options.requireBoundary ?? true

  /** Where the trigger character sits, or -1 when the menu is closed. */
  const start = ref(-1)

  /**
   * A trigger position the user dismissed, or -1.
   *
   * Without this, Escape does nothing observable: closing the menu is
   * immediately undone by the next caret event, which sees the same token
   * still sitting there and reopens it. Remembering *which* token was
   * dismissed keeps it closed for that one while leaving a later trigger free
   * to open normally.
   */
  const dismissedAt = ref(-1)
  const query = ref('')
  const highlighted = ref(0)
  const count = ref(0)

  const active = computed(() => start.value >= 0)

  /**
   * Recomputes from the caret. Call on input, and on anything that can move
   * the cursor without changing the text — clicks and arrow keys — or the menu
   * stays open over a token the user has walked away from.
   */
  function detect(field: TextField): void {
    const caret = field.selectionStart ?? 0
    const before = field.value.slice(0, caret)
    const at = before.lastIndexOf(trigger)

    if (at === -1) {
      // No trigger left in front of the caret, so a dismissal has nothing to
      // refer to any more. Deleting the character and typing it again is
      // starting over, not ignoring your own Escape.
      dismissedAt.value = -1

      return close()
    }

    // Explicitly dismissed and still the same token, so leave it closed. Any
    // other trigger position means this is a different one and the previous
    // dismissal has nothing to say about it.
    if (at === dismissedAt.value) {
      return close()
    }

    dismissedAt.value = -1

    const preceding = at === 0 ? '' : (before[at - 1] ?? '')

    if (requireBoundary && preceding !== '' && !/\s/.test(preceding)) {
      return close()
    }

    const token = before.slice(at + trigger.length)

    // A space ends the token: the user has moved on and is writing prose.
    // The length cap catches the case where they never typed one.
    if (/\s/.test(token) || token.length > maxQuery) {
      return close()
    }

    start.value = at
    query.value = token
  }

  /** Closes the menu without remembering anything — nothing to show, for now. */
  function close(): void {
    start.value = -1
    query.value = ''
    highlighted.value = 0
  }

  /**
   * Closes it because the user asked, and remembers the token so the next
   * keystroke doesn't reopen it over the same one.
   */
  function dismiss(): void {
    dismissedAt.value = start.value

    close()
  }

  /** Told by the consumer how many options it is showing, to bound the cursor. */
  function setCount(value: number): void {
    count.value = value

    if (highlighted.value >= value) {
      highlighted.value = 0
    }
  }

  function move(delta: number): void {
    if (count.value === 0) return

    // Wraps, so holding an arrow key never dead-ends at either end.
    highlighted.value = (highlighted.value + delta + count.value) % count.value
  }

  /**
   * Swaps the trigger and its token for the given text.
   *
   * Returns the new value and where the caret belongs, rather than writing to
   * the field: it is bound with v-model, so the component owns the write — and
   * it has to restore the caret on the next tick anyway, once Vue has rewritten
   * the element and put the cursor at the end.
   */
  function replaceToken(field: TextField, replacement: string): { value: string; caret: number } {
    if (!active.value) {
      return { value: field.value, caret: field.selectionStart ?? field.value.length }
    }

    const caret = field.selectionStart ?? 0
    const value = field.value.slice(0, start.value) + replacement + field.value.slice(caret)
    const position = start.value + replacement.length

    // close(), not dismiss(): the token is gone, so there is nothing to
    // suppress — and suppressing this position would silence a later trigger
    // that happened to land on it.
    close()

    return { value, caret: position }
  }

  return { active, query, highlighted, detect, dismiss, setCount, move, replaceToken }
}
