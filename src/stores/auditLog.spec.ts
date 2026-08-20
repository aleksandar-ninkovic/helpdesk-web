import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuditLogStore } from '@/stores/auditLog'
import type { AuditEntry } from '@/types/helpdesk'

vi.mock('@/lib/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const api = (await import('@/lib/api')).default as unknown as {
  get: ReturnType<typeof vi.fn>
}

function entry(id: number): AuditEntry {
  return {
    id,
    action: 'user.deactivated',
    actor: { id: 3, name: 'Ada' },
    subject_type: 'user',
    subject_id: 4,
    meta: null,
    created_at: '2026-08-20T07:16:41.000000Z',
  }
}

function page(entries: AuditEntry[], current = 1, last = 1, total = entries.length) {
  return { data: { data: entries, meta: { current_page: current, last_page: last, total } } }
}

describe('audit log store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('omits the filter entirely when showing everything', async () => {
    const store = useAuditLogStore()
    api.get.mockResolvedValue(page([entry(1)]))

    await store.load()

    // Sending action='' would ask the API to match an empty value rather than
    // to skip the filter, which is a different question with no results.
    expect(api.get).toHaveBeenCalledWith('/api/audit-log', { params: { page: 1 } })
  })

  it('sends the filter once one is chosen, and starts again from page one', async () => {
    const store = useAuditLogStore()
    api.get.mockResolvedValue(page([entry(1)], 2, 3, 60))

    await store.load()
    await store.loadMore()
    await store.filterBy('tag.merged')

    // A filtered page 3 is not the third page of anything the reader asked
    // for, so changing the filter resets rather than keeping the position.
    expect(api.get).toHaveBeenLastCalledWith('/api/audit-log', {
      params: { page: 1, action: 'tag.merged' },
    })
  })

  it('appends further pages rather than replacing the list', async () => {
    const store = useAuditLogStore()
    api.get.mockResolvedValueOnce(page([entry(3), entry(2)], 1, 2, 3))
    api.get.mockResolvedValueOnce(page([entry(1)], 2, 2, 3))

    await store.load()
    await store.loadMore()

    // The screen reads as one list going backwards in time; paging it by
    // number would make "when did this start" a hunt.
    expect(store.entries.map((row) => row.id)).toEqual([3, 2, 1])
  })

  it('does not ask for a page past the last one', async () => {
    const store = useAuditLogStore()
    api.get.mockResolvedValue(page([entry(1)], 1, 1, 1))

    await store.load()
    await store.loadMore()

    expect(api.get).toHaveBeenCalledTimes(1)
  })

  it('treats a refusal as an answer rather than a crash', async () => {
    const store = useAuditLogStore()
    api.get.mockRejectedValue({ response: { status: 403 } })

    await store.load()

    // An agent who reaches this screen should be told, not shown a page that
    // has visibly broken.
    expect(store.error).not.toBeNull()
    expect(store.entries).toEqual([])
    expect(store.loading).toBe(false)
  })

  it("forgets everything on reset, since the log is one tenant's activity", async () => {
    const store = useAuditLogStore()
    api.get.mockResolvedValue(page([entry(1)], 1, 2, 9))

    await store.load()
    await store.filterBy('inbox.deleted')
    store.reset()

    expect(store.entries).toEqual([])
    expect(store.action).toBe('')
    expect(store.page).toBe(1)
    expect(store.total).toBe(0)
  })
})
