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
  const loaded = ref(false)

  async function load(): Promise<void> {
    if (loaded.value) {
      return
    }

    const [inboxResponse, userResponse] = await Promise.all([
      api.get<{ data: Inbox[] }>('/api/inboxes'),
      api.get<{ data: TenantUser[] }>('/api/users'),
    ])

    inboxes.value = inboxResponse.data.data
    users.value = userResponse.data.data
    loaded.value = true
  }

  return { inboxes, users, loaded, load }
})
