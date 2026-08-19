import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/lib/api'
import { extractValidationErrors, type ValidationErrors } from '@/lib/validation'
import type { Tag } from '@/types/helpdesk'

/**
 * The tenant's tag vocabulary.
 *
 * Loaded once and kept, because the picker needs it on every conversation and
 * it changes rarely. Writes reload it rather than patching in place: usage
 * counts shift as tags are applied, and a stale count is what the admin screen
 * is meant to make trustworthy.
 */
export const useTagsStore = defineStore('tags', () => {
  const list = ref<Tag[]>([])
  const loading = ref(false)
  const errors = ref<ValidationErrors>({})

  async function load(): Promise<void> {
    loading.value = true

    try {
      const { data } = await api.get<{ data: Tag[] }>('/api/tags')
      list.value = data.data
    } finally {
      loading.value = false
    }
  }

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

  /**
   * Applies a tag by name, letting the API create it if it is new.
   *
   * Returns the subject's tags, so a caller can update one conversation
   * without refetching it. The vocabulary is reloaded separately because a new
   * tag has to appear in the picker for everything else too.
   */
  async function applyTo(
    subject: 'conversations' | 'contacts',
    id: number,
    name: string,
  ): Promise<Tag[] | null> {
    errors.value = {}

    try {
      const { data } = await api.post<{ data: Tag[] }>(`/api/${subject}/${id}/tags`, { name })

      void load()

      return data.data
    } catch (error) {
      errors.value = extractValidationErrors(error) ?? { name: ['That tag could not be applied.'] }

      return null
    }
  }

  async function removeFrom(
    subject: 'conversations' | 'contacts',
    id: number,
    tag: Tag,
  ): Promise<boolean> {
    return attempt(async () => {
      await api.delete(`/api/${subject}/${id}/tags/${tag.id}`)
      void load()
    })
  }

  function rename(tag: Tag, name: string): Promise<boolean> {
    return attempt(async () => {
      await api.patch(`/api/tags/${tag.id}`, { name })
      await load()
    })
  }

  function remove(tag: Tag): Promise<boolean> {
    return attempt(async () => {
      await api.delete(`/api/tags/${tag.id}`)
      await load()
    })
  }

  /** Folds one tag into another; everything carrying it moves. */
  function merge(loser: Tag, winner: Tag): Promise<boolean> {
    return attempt(async () => {
      await api.post(`/api/tags/${loser.id}/merge`, { into: winner.id })
      await load()
    })
  }

  function reset(): void {
    list.value = []
    errors.value = {}
  }

  return { list, loading, errors, load, applyTo, removeFrom, rename, remove, merge, reset }
})
