import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/lib/api'
import type { AppNotification } from '@/types/helpdesk'

/** How often the count is refreshed while nothing is pushing it. */
const POLL_MS = 30_000

/**
 * The agent's own notifications.
 *
 * Polled rather than pushed, because there are no websockets yet — Phase 3
 * swaps the poll for a subscription and nothing else here has to change. The
 * interval is deliberately unhurried: this is "something happened while you
 * were looking elsewhere", not a live feed.
 */
export const useNotificationsStore = defineStore('notifications', () => {
  const list = ref<AppNotification[]>([])
  const unread = ref(0)
  const loading = ref(false)
  const muted = ref(readMuted())

  let timer: ReturnType<typeof setInterval> | null = null

  /**
   * Whether the arrival sound is off, remembered per browser.
   *
   * localStorage rather than the server: it is a property of where you are
   * sitting, not of who you are, and the same person on a quiet machine and a
   * shared desk wants different answers.
   */
  function readMuted(): boolean {
    try {
      return localStorage.getItem('notifications.muted') === '1'
    } catch {
      // Private windows and blocked site data both throw rather than return
      // null, and a preference is not worth breaking a page over.
      return false
    }
  }

  function setMuted(value: boolean): void {
    muted.value = value

    try {
      localStorage.setItem('notifications.muted', value ? '1' : '0')
    } catch {
      // Same again: the toggle still works for this session.
    }
  }

  /**
   * Fetches the list and the count together.
   *
   * @returns how many new ones arrived since the last poll, so the caller can
   *          decide whether to make a sound — the store deliberately does not,
   *          because audio is a component's concern.
   */
  async function load(): Promise<number> {
    if (loading.value) return 0

    loading.value = true
    const before = unread.value

    try {
      const { data } = await api.get<{ data: AppNotification[]; meta: { unread: number } }>(
        '/api/notifications',
      )
      list.value = data.data
      unread.value = data.meta.unread

      return Math.max(0, unread.value - before)
    } catch {
      // A poll that fails is not worth reporting; the next one is 30 seconds
      // away and the header simply keeps its last known count.
      return 0
    } finally {
      loading.value = false
    }
  }

  /** Everything at once: opening the list is what answers "is there anything new". */
  async function markAllRead(): Promise<void> {
    if (unread.value === 0) return

    unread.value = 0

    try {
      await api.post('/api/notifications/read')
    } catch {
      // Optimistic. If it failed the next poll restores the true count rather
      // than leaving the badge wrong forever.
    }
  }

  function startPolling(onNew: (count: number) => void): void {
    stopPolling()

    void load().then(onNew)
    timer = setInterval(() => void load().then(onNew), POLL_MS)
  }

  function stopPolling(): void {
    if (timer !== null) {
      clearInterval(timer)
      timer = null
    }
  }

  /** Cleared on logout: one agent's notifications must not outlive their session. */
  function reset(): void {
    stopPolling()
    list.value = []
    unread.value = 0
  }

  return {
    list,
    unread,
    loading,
    muted,
    setMuted,
    load,
    markAllRead,
    startPolling,
    stopPolling,
    reset,
  }
})
