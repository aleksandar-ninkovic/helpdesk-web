import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import api from '@/lib/api'
import { extractValidationErrors, isUnauthenticated, type ValidationErrors } from '@/lib/validation'
import type {
  Conversation,
  ConversationPriority,
  ConversationStatus,
  Message,
  MessageVisibility,
  Paginated,
  SnoozePreset,
} from '@/types/helpdesk'

/** What the list can be narrowed by. Empty string means "no filter". */
export interface ConversationFilters {
  inbox_id: number | ''
  status: ConversationStatus | ''
  assignee_id: number | ''
}

export const useConversationsStore = defineStore('conversations', () => {
  /*
   * The list and the open conversation are kept separately on purpose.
   *
   * They come from different endpoints returning different amounts of data:
   * the list has no messages, the detail does, and they change at different
   * times. Posting a reply should update the open thread without refetching
   * the whole list, and merging them into one structure would make that
   * awkward to express and easy to get wrong.
   */
  const list = ref<Conversation[]>([])
  const listLoading = ref(false)

  const current = ref<Conversation | null>(null)
  const currentLoading = ref(false)

  const filters = ref<ConversationFilters>({ inbox_id: '', status: '', assignee_id: '' })

  /*
   * Search is a different mode rather than another filter. It comes from a
   * different endpoint, is ranked by relevance instead of recency, and the
   * filters don't apply to it, so treating it as a fourth filter would mean
   * pretending the two lists are the same thing when they aren't.
   */
  const query = ref('')
  const errors = ref<ValidationErrors>({})

  /** Other open threads from the open conversation's contact. */
  const siblings = ref<Conversation[]>([])

  /** Drops empty values so we don't send `?status=` and filter on nothing. */
  function activeFilters(): Record<string, string | number> {
    const params: Record<string, string | number> = {}

    for (const [key, value] of Object.entries(filters.value)) {
      if (value !== '') {
        params[key] = value
      }
    }

    return params
  }

  /** Below this the API rejects the query, so there's no point asking. */
  const MIN_QUERY = 2

  const searching = computed(() => query.value.trim().length >= MIN_QUERY)

  async function loadList(): Promise<void> {
    listLoading.value = true

    try {
      const { data } = searching.value
        ? await api.get<Paginated<Conversation>>('/api/conversations/search', {
            params: { q: query.value.trim() },
          })
        : await api.get<Paginated<Conversation>>('/api/conversations', {
            params: activeFilters(),
          })

      list.value = data.data
    } catch (error) {
      // A 401 here is the session ending, not a failure worth reporting: the
      // interceptor is already redirecting to login. It reaches this watcher
      // because logging out resets the filters, which the list view watches,
      // so the reset fires one last fetch on the way out.
      if (!isUnauthenticated(error)) {
        throw error
      }
    } finally {
      listLoading.value = false
    }
  }

  /** Leaves search mode and restores the filtered list. */
  async function clearSearch(): Promise<void> {
    query.value = ''
    await loadList()
  }

  async function open(id: number): Promise<void> {
    currentLoading.value = true
    errors.value = {}

    try {
      const { data } = await api.get<{ data: Conversation }>(`/api/conversations/${id}`)
      current.value = data.data

      // Not awaited: the thread should render without waiting on a hint.
      void loadSiblings(id)
    } catch (error) {
      // A conversation in an inbox you can't reach answers 403, and one from
      // another tenant 404. Both mean the same thing to the UI: not yours.
      //
      // A 401 does not. It means the session ended, and the interceptor is
      // already sending the user to log in again: showing "isn't available"
      // underneath that would blame the conversation for an expired login,
      // which is exactly how this read before.
      if (!isUnauthenticated(error)) {
        current.value = null
      }
    } finally {
      currentLoading.value = false
    }
  }

  function close(): void {
    current.value = null
    siblings.value = []
    errors.value = {}
  }

  /**
   * Appends to the open thread rather than refetching it, so the reply shows
   * up immediately and the scroll position survives.
   */
  async function reply(
    body: string,
    visibility: MessageVisibility,
    files: File[] = [],
  ): Promise<boolean> {
    if (current.value === null) {
      return false
    }

    errors.value = {}

    try {
      /*
       * Multipart always, not only when files are present. One request shape
       * means one code path on both sides, and the API stores attachments
       * before announcing the message, so sending them separately would
       * reopen the ordering problem that guarantee exists to close.
       */
      const form = new FormData()
      form.append('body', body)
      form.append('visibility', visibility)
      files.forEach((file) => form.append('attachments[]', file))

      const { data } = await api.post<{ data: Message }>(
        `/api/conversations/${current.value.id}/messages`,
        form,
      )

      current.value.messages = [...(current.value.messages ?? []), data.data]

      // The list row shows last activity, so it has to move too.
      touchListRow(current.value.id, { last_message_at: data.data.created_at })

      return true
    } catch (error) {
      errors.value = extractValidationErrors(error) ?? { body: ['Could not post that message.'] }

      return false
    }
  }

  /** Status, priority or assignee. Only send what changed. */
  async function update(changes: {
    status?: ConversationStatus
    priority?: ConversationPriority
    assignee_id?: number | null
  }): Promise<boolean> {
    if (current.value === null) {
      return false
    }

    errors.value = {}

    try {
      const { data } = await api.patch<{ data: Conversation }>(
        `/api/conversations/${current.value.id}`,
        changes,
      )

      // Keep the messages we already have: the PATCH response doesn't include
      // them, and dropping them would blank the thread.
      current.value = { ...data.data, messages: current.value.messages }
      touchListRow(data.data.id, data.data)

      return true
    } catch (error) {
      errors.value = extractValidationErrors(error) ?? { status: ['Could not update.'] }

      return false
    }
  }

  /**
   * Puts the open conversation down until a time.
   *
   * Takes a preset or an instant, never both, matching the API: a preset is
   * resolved on the server against the tenant's working hours, which the
   * browser does not know and should not be told just to label a button.
   *
   * The row is dropped from the list rather than updated, because the default
   * list excludes snoozed threads: leaving it there would show a conversation
   * the next refresh makes disappear.
   */
  async function snooze(options: { preset?: SnoozePreset; until?: string }): Promise<boolean> {
    if (current.value === null) {
      return false
    }

    errors.value = {}

    try {
      const { data } = await api.post<{ data: Conversation }>(
        `/api/conversations/${current.value.id}/snooze`,
        options,
      )

      current.value = { ...data.data, messages: current.value.messages }
      list.value = list.value.filter((conversation) => conversation.id !== data.data.id)

      return true
    } catch (error) {
      errors.value = extractValidationErrors(error) ?? { snooze: ['Could not snooze.'] }

      return false
    }
  }

  /** Brings a snoozed conversation back by hand. Nobody is notified. */
  async function wake(): Promise<boolean> {
    if (current.value === null) {
      return false
    }

    errors.value = {}

    try {
      const { data } = await api.delete<{ data: Conversation }>(
        `/api/conversations/${current.value.id}/snooze`,
      )

      current.value = { ...data.data, messages: current.value.messages }
      touchListRow(data.data.id, data.data)

      return true
    } catch (error) {
      errors.value = extractValidationErrors(error) ?? { snooze: ['Could not wake.'] }

      return false
    }
  }

  /**
   * Patches one row of the list in place, so the list doesn't need refetching.
   * Mutates the existing object rather than replacing it by index. Vue tracks
   * that fine, and it avoids indexed access that TypeScript can't prove is
   * defined.
   */
  function touchListRow(id: number, changes: Partial<Conversation>): void {
    const row = list.value.find((conversation) => conversation.id === id)

    if (row !== undefined) {
      Object.assign(row, changes)
    }
  }

  /** Clears everything, so one user's data can't outlive their session. */
  /**
   * Other open conversations from the same contact.
   *
   * The signal that makes merging discoverable. Loaded per conversation and
   * cleared when one closes, so an old contact's threads can never be shown
   * against a new one.
   */
  async function loadSiblings(id: number): Promise<void> {
    siblings.value = []

    try {
      const { data } = await api.get<{ data: Conversation[] }>(`/api/conversations/${id}/siblings`)
      siblings.value = data.data
    } catch {
      // A hint nobody asked for must not break the screen it appears on.
      siblings.value = []
    }
  }

  /**
   * Folds the open conversation into another and returns the survivor.
   *
   * The caller navigates: after this the current conversation is a tombstone
   * holding no messages, so staying on it would show an empty thread.
   */
  async function mergeInto(winnerId: number): Promise<Conversation | null> {
    const id = current.value?.id

    if (id === undefined) return null

    errors.value = {}

    try {
      const { data } = await api.post<{ data: Conversation }>(`/api/conversations/${id}/merge`, {
        into: winnerId,
      })

      return data.data
    } catch (error) {
      errors.value = extractValidationErrors(error) ?? {
        general: ['Those conversations could not be merged.'],
      }

      return null
    }
  }

  function reset(): void {
    list.value = []
    current.value = null
    siblings.value = []
    filters.value = { inbox_id: '', status: '', assignee_id: '' }
    // Cleared with everything else: reset() runs on logout, and a search term
    // left behind would show the next person what the last one was looking for.
    query.value = ''
    errors.value = {}
  }

  return {
    list,
    listLoading,
    current,
    currentLoading,
    filters,
    query,
    searching,
    errors,
    siblings,
    loadList,
    clearSearch,
    open,
    close,
    reply,
    update,
    snooze,
    wake,
    loadSiblings,
    mergeInto,
    reset,
  }
})
