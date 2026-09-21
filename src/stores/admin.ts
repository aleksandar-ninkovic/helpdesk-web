import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/lib/api'
import { extractValidationErrors, type ValidationErrors } from '@/lib/validation'
import type {
  AssignmentStrategy,
  BusinessHour,
  BusinessSchedule,
  Inbox,
  Invitation,
  TenantProfile,
  TenantUser,
  UserRole,
} from '@/types/helpdesk'

/**
 * Everything the admin screens read and write.
 *
 * One store for every admin screen, because they are one subject (the
 * tenant's setup) and they refer to each other: staffing an inbox needs the
 * people list, and inviting someone changes who can be staffed. Splitting
 * them would mean files that each import the others.
 *
 * Every mutation returns a boolean rather than throwing, so a view can decide
 * what to do without a try/catch of its own. Failures land in `errors`.
 */
export const useAdminStore = defineStore('admin', () => {
  const people = ref<TenantUser[]>([])
  const invitations = ref<Invitation[]>([])
  const inboxes = ref<Inbox[]>([])
  const schedule = ref<BusinessSchedule | null>(null)
  const tenantProfile = ref<TenantProfile | null>(null)

  const loading = ref(false)
  const errors = ref<ValidationErrors>({})

  /** Includes deactivated people: this is the screen that has to show them. */
  async function loadPeople(): Promise<void> {
    const { data } = await api.get<{ data: TenantUser[] }>('/api/users', {
      params: { include_deactivated: 1 },
    })
    people.value = data.data
  }

  async function loadInvitations(): Promise<void> {
    const { data } = await api.get<{ data: Invitation[] }>('/api/invitations')
    invitations.value = data.data
  }

  async function loadInboxes(): Promise<void> {
    const { data } = await api.get<{ data: Inbox[] }>('/api/inboxes')
    inboxes.value = data.data
  }

  /** The tabs share a store, and each one needs the people list. */
  async function loadSchedule(): Promise<void> {
    const { data } = await api.get<{ data: BusinessSchedule }>('/api/business-hours')
    schedule.value = data.data
  }

  /**
   * Saves the whole week at once, which is what the API expects and how the
   * screen is edited: moving Friday and dropping Saturday is one action, not
   * two requests that could half-apply.
   */
  function saveSchedule(timezone: string, hours: BusinessHour[]): Promise<boolean> {
    return attempt(async () => {
      const { data } = await api.put<{ data: BusinessSchedule }>('/api/business-hours', {
        timezone,
        hours,
      })
      schedule.value = data.data
    })
  }

  /** The tenant's published contact details: what a signature tells a customer. */
  async function loadTenantProfile(): Promise<void> {
    const { data } = await api.get<{ data: TenantProfile }>('/api/tenant/profile')
    tenantProfile.value = data.data
  }

  function saveTenantProfile(draft: Partial<TenantProfile>): Promise<boolean> {
    return attempt(async () => {
      const { data } = await api.put<{ data: TenantProfile }>('/api/tenant/profile', draft)
      tenantProfile.value = data.data
    })
  }

  async function loadAll(): Promise<void> {
    loading.value = true

    try {
      await Promise.all([loadPeople(), loadInvitations(), loadInboxes()])
    } finally {
      loading.value = false
    }
  }

  /**
   * Wraps a write so every caller reports failure the same way. The API
   * refuses anything the authority rule forbids, so a 403 here is a real
   * answer rather than a bug: the UI hides those actions, but hiding a
   * button is not authorization.
   */
  async function attempt(action: () => Promise<void>): Promise<boolean> {
    errors.value = {}

    try {
      await action()

      return true
    } catch (error) {
      errors.value = extractValidationErrors(error) ?? {
        general: ['That change was refused.'],
      }

      return false
    }
  }

  function setRole(user: TenantUser, role: UserRole): Promise<boolean> {
    return attempt(async () => {
      await api.patch(`/api/users/${user.id}`, { role })
      await loadPeople()
    })
  }

  function setActive(user: TenantUser, active: boolean): Promise<boolean> {
    return attempt(async () => {
      await api.post(`/api/users/${user.id}/${active ? 'reactivate' : 'deactivate'}`)
      await loadPeople()
    })
  }

  function invite(email: string, role: UserRole): Promise<boolean> {
    return attempt(async () => {
      await api.post('/api/invitations', { email, role })
      await loadInvitations()
    })
  }

  function revokeInvitation(invitation: Invitation): Promise<boolean> {
    return attempt(async () => {
      await api.delete(`/api/invitations/${invitation.id}`)
      await loadInvitations()
    })
  }

  function createInbox(name: string, address: string): Promise<boolean> {
    return attempt(async () => {
      await api.post('/api/inboxes', { name, address })
      await loadInboxes()
    })
  }

  function setInboxMembers(inbox: Inbox, memberIds: number[]): Promise<boolean> {
    return attempt(async () => {
      await api.patch(`/api/inboxes/${inbox.id}`, { member_ids: memberIds })
      await loadInboxes()
    })
  }

  /** The sign-off appended to public replies from this inbox. */
  function setInboxSignature(inbox: Inbox, signature: string | null): Promise<boolean> {
    return attempt(async () => {
      await api.patch(`/api/inboxes/${inbox.id}`, { signature })
      await loadInboxes()
    })
  }

  function deleteInbox(inbox: Inbox): Promise<boolean> {
    return attempt(async () => {
      await api.delete(`/api/inboxes/${inbox.id}`)
      await loadInboxes()
    })
  }

  /**
   * How this inbox hands out conversations nobody has taken.
   *
   * A staffing decision rather than a preference, which is why it lives on the
   * inbox behind the admin policy and not on the person.
   */
  function setInboxAssignmentStrategy(
    inbox: Inbox,
    strategy: AssignmentStrategy,
  ): Promise<boolean> {
    return attempt(async () => {
      await api.patch(`/api/inboxes/${inbox.id}`, { assignment_strategy: strategy })
      await loadInboxes()
    })
  }

  /** Cleared on logout, so one admin's view can't outlive their session. */
  function reset(): void {
    people.value = []
    invitations.value = []
    inboxes.value = []
    schedule.value = null
    tenantProfile.value = null
    errors.value = {}
  }

  return {
    people,
    invitations,
    inboxes,
    schedule,
    tenantProfile,
    loading,
    errors,
    loadAll,
    setRole,
    setActive,
    invite,
    revokeInvitation,
    createInbox,
    setInboxMembers,
    setInboxSignature,
    setInboxAssignmentStrategy,
    deleteInbox,
    loadSchedule,
    saveSchedule,
    loadTenantProfile,
    saveTenantProfile,
    reset,
  }
})
