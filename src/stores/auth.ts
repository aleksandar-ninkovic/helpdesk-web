import { defineStore } from 'pinia'
import { ref } from 'vue'
import api, { ensureCsrfCookie } from '@/lib/api'
import type { UserRole } from '@/types/helpdesk'
import { useAdminStore } from '@/stores/admin'
import { useAuditLogStore } from '@/stores/auditLog'
import { useCannedResponsesStore } from '@/stores/cannedResponses'
import { useConversationsStore } from '@/stores/conversations'
import { useLookupsStore } from '@/stores/lookups'
import { useNotificationsStore } from '@/stores/notifications'
import { useTagsStore } from '@/stores/tags'

export interface User {
  id: number
  name: string
  first_name?: string | null
  last_name?: string | null
  email: string
  phone?: string | null
  email_notifications?: boolean
  accepts_assignments?: boolean
  /** Already returned by /api/user; needed to decide who sees the admin area. */
  role: UserRole
}

export interface ProfileDraft {
  name: string
  first_name: string | null
  last_name: string | null
  phone: string | null
  email_notifications: boolean
  accepts_assignments: boolean
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  // Distinguishes "haven't checked yet" from "checked, not logged in" so the
  // UI/router guard can wait for the initial /api/user check before deciding
  // whether to redirect.
  const initialized = ref(false)

  async function fetchUser(): Promise<void> {
    try {
      const { data } = await api.get<User>('/api/user')
      user.value = data
    } catch {
      user.value = null
    } finally {
      initialized.value = true
    }
  }

  /**
   * Someone editing their own details.
   *
   * The response replaces `user` rather than the caller patching fields in:
   * the header renders `user.name`, and a save that left it stale would look
   * like the save had not worked.
   */
  async function updateProfile(draft: ProfileDraft): Promise<boolean> {
    try {
      const { data } = await api.patch<{ data: User }>('/api/profile', draft)
      user.value = data.data

      return true
    } catch {
      return false
    }
  }

  async function login(email: string, password: string): Promise<void> {
    await ensureCsrfCookie()
    await api.post('/api/login', { email, password })
    await fetchUser()
  }

  /**
   * Accepting an invitation is the only way an account is created: there is
   * no self-registration. The email isn't sent: it comes from the invitation
   * server-side, so acceptance can't be pointed at a different address.
   */
  async function acceptInvitation(
    token: string,
    name: string,
    password: string,
    passwordConfirmation: string,
  ): Promise<void> {
    await ensureCsrfCookie()
    await api.post(`/api/invitations/token/${token}/accept`, {
      name,
      password,
      password_confirmation: passwordConfirmation,
    })
    await fetchUser()
  }

  /**
   * Drops every trace of the current user from the client.
   *
   * Pinia stores outlive a logout, they're module state, not page state, so
   * whatever the previous user loaded would still be sitting there for the
   * next one. That leaked another user's inbox names into the filter dropdown
   * once already.
   *
   * Separate from logout() because a session can also end without anyone
   * choosing it: expiry gets here through the 401 handler, and it must clear
   * exactly the same things. Two code paths clearing "most" of the same state
   * is how the leak above happens again.
   */
  function forgetSession(): void {
    user.value = null

    useAdminStore().reset()
    useAuditLogStore().reset()
    useCannedResponsesStore().reset()
    useConversationsStore().reset()
    useTagsStore().reset()
    useLookupsStore().reset()
    useNotificationsStore().reset()
  }

  async function logout(): Promise<void> {
    await api.post('/api/logout')

    forgetSession()
  }

  return {
    user,
    initialized,
    fetchUser,
    updateProfile,
    login,
    acceptInvitation,
    logout,
    forgetSession,
  }
})
