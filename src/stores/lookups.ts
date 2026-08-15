import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/lib/api'
import type { Inbox, TenantUser } from '@/types/helpdesk'

/**
 * The two reference lists the conversation screen needs: inboxes to filter by,
 * and colleagues to assign to.
 *
 * One store rather than two, because they're fetched together when the screen
 * opens and neither has behaviour of its own — splitting them would be two
 * files of the same four lines.
 */
export const useLookupsStore = defineStore('lookups', () => {
  const inboxes = ref<Inbox[]>([])
  const users = ref<TenantUser[]>([])

  /**
   * Deliberately uncached.
   *
   * These lists are per-user, not per-tenant: an agent sees only the inboxes
   * they're a member of, an admin sees all of them. A cache that survived a
   * logout showed the previous user's inboxes to the next one. Called once
   * per visit to the conversation screen, so refetching costs two small
   * requests and removes a whole class of staleness.
   */
  async function load(): Promise<void> {
    const [inboxResponse, userResponse] = await Promise.all([
      api.get<{ data: Inbox[] }>('/api/inboxes'),
      api.get<{ data: TenantUser[] }>('/api/users'),
    ])

    inboxes.value = inboxResponse.data.data
    users.value = userResponse.data.data
  }

  function reset(): void {
    inboxes.value = []
    users.value = []
  }

  return { inboxes, users, load, reset }
})
