import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/lib/api'
import type { AuditAction, AuditEntry, Paginated } from '@/types/helpdesk'

/**
 * The tenant's audit trail.
 *
 * Not loaded once and kept, unlike the tag vocabulary: this table only grows,
 * it is read on one screen, and a cached page would be wrong the moment anyone
 * did anything. Every visit and every filter change refetches.
 *
 * Pages accumulate rather than replace, because the screen reads as one list
 * going backwards in time and paging that by number would make "when did this
 * start" a hunt.
 */
export const useAuditLogStore = defineStore('auditLog', () => {
  const entries = ref<AuditEntry[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const action = ref<AuditAction | ''>('')
  const page = ref(1)
  const lastPage = ref(1)
  const total = ref(0)

  async function fetchPage(next: number): Promise<void> {
    loading.value = true
    error.value = null

    try {
      const { data } = await api.get<Paginated<AuditEntry>>('/api/audit-log', {
        params: {
          page: next,
          // Omitted rather than sent empty: the API treats a missing filter as
          // "everything" and an empty one as a value to match.
          ...(action.value ? { action: action.value } : {}),
        },
      })

      entries.value = next === 1 ? data.data : [...entries.value, ...data.data]
      page.value = data.meta?.current_page ?? next
      lastPage.value = data.meta?.last_page ?? next
      total.value = data.meta?.total ?? entries.value.length
    } catch {
      // A 403 is a real answer here, not a crash: an agent who reaches this
      // screen should be told, not shown a broken page.
      error.value = 'That log could not be loaded.'
    } finally {
      loading.value = false
    }
  }

  function load(): Promise<void> {
    return fetchPage(1)
  }

  function loadMore(): Promise<void> {
    return page.value < lastPage.value ? fetchPage(page.value + 1) : Promise.resolve()
  }

  /** Changing the filter starts the list again; a filtered page 3 means nothing. */
  function filterBy(next: AuditAction | ''): Promise<void> {
    action.value = next

    return fetchPage(1)
  }

  function reset(): void {
    entries.value = []
    error.value = null
    action.value = ''
    page.value = 1
    lastPage.value = 1
    total.value = 0
  }

  return { entries, loading, error, action, page, lastPage, total, load, loadMore, filterBy, reset }
})
