import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useConversationsStore } from '@/stores/conversations'

/*
 * The api module is mocked rather than the network, so these tests describe
 * what the store does with a response — which is where the logic actually is.
 * Whether axios can reach Laravel is the API suite's problem, not this one's.
 */
vi.mock('@/lib/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}))

// Imported after the mock so we get the mocked instance.
const api = (await import('@/lib/api')).default as unknown as {
  get: ReturnType<typeof vi.fn>
  post: ReturnType<typeof vi.fn>
  patch: ReturnType<typeof vi.fn>
}

/** An axios-shaped response failure at whatever status. */
function httpError(status: number) {
  return { isAxiosError: true, response: { status, data: {} } }
}

/** An axios-shaped 422, which is what Laravel sends for validation failures. */
function validationError(errors: Record<string, string[]>) {
  return {
    isAxiosError: true,
    response: { status: 422, data: { errors } },
  }
}

const conversation = {
  id: 7,
  subject: 'Password reset',
  status: 'open' as const,
  priority: 'normal' as const,
  last_message_at: '2026-08-15T10:00:00Z',
  created_at: '2026-08-15T09:00:00Z',
  messages: [],
}

describe('conversations store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('loads the list', async () => {
    api.get.mockResolvedValue({ data: { data: [conversation] } })
    const store = useConversationsStore()

    await store.loadList()

    expect(store.list).toHaveLength(1)
    expect(store.listLoading).toBe(false)
  })

  it('sends only the filters that are set', async () => {
    api.get.mockResolvedValue({ data: { data: [] } })
    const store = useConversationsStore()

    store.filters.status = 'open'
    // inbox_id and assignee_id stay empty and must not be sent, or the API
    // would filter on an empty value.
    await store.loadList()

    expect(api.get).toHaveBeenCalledWith('/api/conversations', { params: { status: 'open' } })
  })

  it('opens a conversation', async () => {
    api.get.mockResolvedValue({ data: { data: conversation } })
    const store = useConversationsStore()

    await store.open(7)

    expect(store.current?.id).toBe(7)
  })

  it('treats an unreachable conversation as simply not there', async () => {
    api.get.mockRejectedValue({ isAxiosError: true, response: { status: 403 } })
    const store = useConversationsStore()

    await store.open(7)

    expect(store.current).toBeNull()
    expect(store.currentLoading).toBe(false)
  })

  it('appends a reply to the open thread instead of refetching', async () => {
    api.get.mockResolvedValue({ data: { data: { ...conversation, messages: [] } } })
    api.post.mockResolvedValue({
      data: { data: { id: 99, body_text: 'On it', visibility: 'public', created_at: 'now' } },
    })
    const store = useConversationsStore()
    await store.open(7)

    api.get.mockClear()

    const ok = await store.reply('On it', 'public')

    expect(ok).toBe(true)
    expect(store.current?.messages).toHaveLength(1)
    // The point is that *replying* refetches nothing, so the counter is reset
    // after opening rather than counting every call the store has ever made —
    // open() legitimately fetches the thread and its sibling hint.
    expect(api.get).not.toHaveBeenCalled()
  })

  it('moves the matching list row when a reply lands', async () => {
    api.get
      .mockResolvedValueOnce({ data: { data: [{ ...conversation, last_message_at: 'old' }] } })
      .mockResolvedValueOnce({ data: { data: conversation } })
    api.post.mockResolvedValue({
      data: { data: { id: 99, body_text: 'On it', visibility: 'public', created_at: 'newer' } },
    })
    const store = useConversationsStore()
    await store.loadList()
    await store.open(7)

    await store.reply('On it', 'public')

    expect(store.list[0]?.last_message_at).toBe('newer')
  })

  it('surfaces a validation failure as field errors', async () => {
    api.get.mockResolvedValue({ data: { data: conversation } })
    api.post.mockRejectedValue(validationError({ body: ['The body field is required.'] }))
    const store = useConversationsStore()
    await store.open(7)

    const ok = await store.reply('', 'public')

    expect(ok).toBe(false)
    expect(store.errors.body?.[0]).toBe('The body field is required.')
  })

  it('reset clears list and selection so nothing outlives a session', async () => {
    api.get.mockResolvedValue({ data: { data: [conversation] } })
    const store = useConversationsStore()
    await store.loadList()
    store.filters.status = 'open'

    store.reset()

    expect(store.list).toEqual([])
    expect(store.current).toBeNull()
    expect(store.filters.status).toBe('')
  })

  it('keeps the thread when updating status, since PATCH does not return messages', async () => {
    api.get.mockResolvedValue({
      data: { data: { ...conversation, messages: [{ id: 1, body_text: 'hi' }] } },
    })
    api.patch.mockResolvedValue({ data: { data: { ...conversation, status: 'resolved' } } })
    const store = useConversationsStore()
    await store.open(7)

    await store.update({ status: 'resolved' })

    expect(store.current?.status).toBe('resolved')
    expect(store.current?.messages).toHaveLength(1)
  })

  describe('search', () => {
    it('uses the search endpoint once the query is long enough', async () => {
      const store = useConversationsStore()
      api.get.mockResolvedValue({ data: { data: [conversation] } })

      store.query = 'password'
      await store.loadList()

      expect(api.get).toHaveBeenCalledWith('/api/conversations/search', {
        params: { q: 'password' },
      })
    })

    it('stays on the filtered list for a query that is too short', async () => {
      const store = useConversationsStore()
      api.get.mockResolvedValue({ data: { data: [] } })

      // The API rejects anything under two characters, so asking would only
      // buy a 422.
      store.query = 'p'
      await store.loadList()

      expect(api.get).toHaveBeenCalledWith('/api/conversations', expect.anything())
    })

    it('trims the query, so trailing spaces do not start a search', async () => {
      const store = useConversationsStore()
      api.get.mockResolvedValue({ data: { data: [] } })

      store.query = '   '
      await store.loadList()

      expect(store.searching).toBe(false)
      expect(api.get).toHaveBeenCalledWith('/api/conversations', expect.anything())
    })

    it('clearing search returns to the filtered list', async () => {
      const store = useConversationsStore()
      api.get.mockResolvedValue({ data: { data: [] } })

      store.query = 'password'
      await store.clearSearch()

      expect(store.query).toBe('')
      expect(api.get).toHaveBeenLastCalledWith('/api/conversations', expect.anything())
    })

    it('reset clears the query too', () => {
      const store = useConversationsStore()

      // reset() runs on logout. A search term surviving it would show the next
      // person what the last one was looking for.
      store.query = 'password'
      store.reset()

      expect(store.query).toBe('')
    })
  })

  describe('expired sessions', () => {
    it('does not blame the conversation when the session has ended', async () => {
      const store = useConversationsStore()
      store.current = { ...conversation }

      api.get.mockRejectedValue(httpError(401))
      await store.open(7)

      // A 401 means "log in again", which the interceptor is already acting
      // on. Clearing here as well would render "that conversation isn't
      // available" underneath the redirect, blaming the record for an expired
      // login — which is how this read before.
      expect(store.current).not.toBeNull()
    })

    it('still clears the pane when the conversation really is not yours', async () => {
      const store = useConversationsStore()
      store.current = { ...conversation }

      api.get.mockRejectedValue(httpError(403))
      await store.open(7)

      expect(store.current).toBeNull()
    })
  })

  describe('replying with files', () => {
    it('sends multipart, with the files under attachments[]', async () => {
      const store = useConversationsStore()
      store.current = { ...conversation, messages: [] }

      api.post.mockResolvedValue({ data: { data: { id: 9, created_at: 'now' } } })

      const file = new File(['bytes'], 'contract.pdf', { type: 'application/pdf' })
      await store.reply('signed copy attached', 'public', [file])

      const [, body] = api.post.mock.calls[0] ?? []

      expect(body).toBeInstanceOf(FormData)
      expect((body as FormData).getAll('attachments[]')).toHaveLength(1)
      expect((body as FormData).get('body')).toBe('signed copy attached')
    })

    it('still sends multipart when there are no files', async () => {
      const store = useConversationsStore()
      store.current = { ...conversation, messages: [] }

      api.post.mockResolvedValue({ data: { data: { id: 9, created_at: 'now' } } })

      await store.reply('no files here', 'public')

      // One request shape either way: two would mean two code paths on both
      // sides of the wire, differing only in something easy to get wrong.
      const [, body] = api.post.mock.calls[0] ?? []

      expect(body).toBeInstanceOf(FormData)
      expect((body as FormData).getAll('attachments[]')).toHaveLength(0)
    })
  })

  it("loads the contact's other open threads when a conversation opens", async () => {
    api.get.mockImplementation((url: string) =>
      Promise.resolve(
        url.endsWith('/siblings')
          ? { data: { data: [{ ...conversation, id: 8 }] } }
          : { data: { data: { ...conversation, messages: [] } } },
      ),
    )
    const store = useConversationsStore()

    await store.open(7)
    await Promise.resolve()

    // The hint is fetched alongside the thread, not awaited before rendering it.
    expect(store.siblings.map((row) => row.id)).toEqual([8])
  })

  it('keeps the thread readable when the sibling hint fails', async () => {
    api.get.mockImplementation((url: string) =>
      url.endsWith('/siblings')
        ? Promise.reject({ isAxiosError: true, response: { status: 500 } })
        : Promise.resolve({ data: { data: { ...conversation, messages: [] } } }),
    )
    const store = useConversationsStore()

    await store.open(7)
    await Promise.resolve()

    // A hint nobody asked for must not break the screen it appears on.
    expect(store.current).not.toBeNull()
    expect(store.siblings).toEqual([])
  })

  it('clears the sibling hint when the conversation closes', async () => {
    api.get.mockImplementation((url: string) =>
      Promise.resolve(
        url.endsWith('/siblings')
          ? { data: { data: [{ ...conversation, id: 8 }] } }
          : { data: { data: { ...conversation, messages: [] } } },
      ),
    )
    const store = useConversationsStore()

    await store.open(7)
    await Promise.resolve()
    store.close()

    // Otherwise one contact's threads would be offered against the next.
    expect(store.siblings).toEqual([])
  })

  it('merges the open conversation into another and returns the survivor', async () => {
    api.get.mockResolvedValue({ data: { data: { ...conversation, messages: [] } } })
    api.post.mockResolvedValue({ data: { data: { ...conversation, id: 8 } } })
    const store = useConversationsStore()
    await store.open(7)

    const survivor = await store.mergeInto(8)

    expect(api.post).toHaveBeenCalledWith('/api/conversations/7/merge', { into: 8 })
    expect(survivor?.id).toBe(8)
  })

  it('reports a refused merge rather than throwing', async () => {
    api.get.mockResolvedValue({ data: { data: { ...conversation, messages: [] } } })
    // The real shape Laravel sends: a 422 always carries a body. A bare
    // { status: 422 } is not a case the app can meet.
    api.post.mockRejectedValue({
      isAxiosError: true,
      response: { status: 422, data: { message: 'refused', errors: { into: ['Not that one.'] } } },
    })
    const store = useConversationsStore()
    await store.open(7)

    const survivor = await store.mergeInto(8)

    expect(survivor).toBeNull()
    expect(store.errors.into).toEqual(['Not that one.'])
  })

  it('does not report a session ending as a list failure', async () => {
    const store = useConversationsStore()
    api.get.mockRejectedValue({ isAxiosError: true, response: { status: 401 } })

    // Logging out resets the filters, which the list view watches, so the
    // reset fires one last fetch on the way out. That 401 is the session
    // ending — the interceptor is already redirecting — and letting it throw
    // put an unhandled rejection in the console on every logout.
    await expect(store.loadList()).resolves.toBeUndefined()
    expect(store.listLoading).toBe(false)
  })

  it('still surfaces a genuine list failure', async () => {
    const store = useConversationsStore()
    api.get.mockRejectedValue({ isAxiosError: true, response: { status: 500 } })

    await expect(store.loadList()).rejects.toBeDefined()
  })
})
