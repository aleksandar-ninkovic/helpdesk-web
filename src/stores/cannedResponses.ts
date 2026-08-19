import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/lib/api'
import { extractValidationErrors, type ValidationErrors } from '@/lib/validation'
import type { CannedResponse } from '@/types/helpdesk'

/**
 * Saved replies, for the composer picker and the management screen.
 *
 * Its own store rather than part of the conversations one: these outlive any
 * single conversation, are edited somewhere else entirely, and the picker
 * needs them loaded before a conversation is even open.
 */
export const useCannedResponsesStore = defineStore('cannedResponses', () => {
  const list = ref<CannedResponse[]>([])
  const loading = ref(false)
  const errors = ref<ValidationErrors>({})

  /**
   * The placeholders a reply may contain, as the API defines them.
   *
   * Fetched rather than listed here: a token offered in the editor but not
   * substituted renders as nothing, which reads as a broken reply instead of
   * two lists that drifted apart.
   */
  const placeholders = ref<string[]>([])

  /**
   * `all` asks for every response in the tenant, which the API honours only
   * for admins. It is for the management screen — the picker wants the short
   * list, not fifty colleagues' shorthand.
   */
  async function load(all = false): Promise<void> {
    loading.value = true

    try {
      const { data } = await api.get<{ data: CannedResponse[] }>('/api/canned-responses', {
        params: all ? { all: 1 } : {},
      })
      list.value = data.data
    } finally {
      loading.value = false
    }
  }

  async function loadPlaceholders(): Promise<void> {
    if (placeholders.value.length > 0) return

    const { data } = await api.get<{ data: string[] }>('/api/canned-responses/placeholders')
    placeholders.value = data.data
  }

  /** Every write reports failure the same way, as in the admin store. */
  async function attempt(action: () => Promise<void>): Promise<boolean> {
    errors.value = {}

    try {
      await action()

      return true
    } catch (error) {
      errors.value = extractValidationErrors(error) ?? { general: ['That change was refused.'] }

      return false
    }
  }

  function save(
    fields: { name: string; body: string; shortcode: string | null; shared: boolean },
    existing?: CannedResponse,
    all = false,
  ): Promise<boolean> {
    return attempt(async () => {
      if (existing) {
        await api.patch(`/api/canned-responses/${existing.id}`, fields)
      } else {
        await api.post('/api/canned-responses', fields)
      }

      await load(all)
    })
  }

  function remove(response: CannedResponse, all = false): Promise<boolean> {
    return attempt(async () => {
      await api.delete(`/api/canned-responses/${response.id}`)
      await load(all)
    })
  }

  /** Publishes someone's personal response to the whole tenant. */
  function promote(response: CannedResponse, all = false): Promise<boolean> {
    return attempt(async () => {
      await api.post(`/api/canned-responses/${response.id}/promote`)
      await load(all)
    })
  }

  /**
   * The response with its placeholders filled for one conversation.
   *
   * Fetched rather than substituted here: the values come from records the
   * client doesn't hold, and the agent should see the real text before it goes
   * anywhere near a customer.
   */
  async function render(conversationId: number, response: CannedResponse): Promise<string | null> {
    try {
      const { data } = await api.get<{ data: { body: string } }>(
        `/api/conversations/${conversationId}/canned-responses/${response.id}`,
      )

      return data.data.body
    } catch {
      return null
    }
  }

  function reset(): void {
    list.value = []
    errors.value = {}
  }

  return {
    list,
    loading,
    errors,
    placeholders,
    load,
    loadPlaceholders,
    save,
    remove,
    promote,
    render,
    reset,
  }
})
