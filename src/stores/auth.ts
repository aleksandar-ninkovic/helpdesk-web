import { defineStore } from 'pinia'
import { ref } from 'vue'
import { isAxiosError } from 'axios'
import api, { ensureCsrfCookie } from '@/lib/api'

export interface User {
  id: number
  name: string
  email: string
}

export interface ValidationErrors {
  [field: string]: string[]
}

/** Laravel's standard validation error response shape (422). */
export function extractValidationErrors(error: unknown): ValidationErrors | null {
  if (isAxiosError(error) && error.response?.status === 422) {
    return error.response.data.errors ?? null
  }
  return null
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

  async function login(email: string, password: string): Promise<void> {
    await ensureCsrfCookie()
    await api.post('/api/login', { email, password })
    await fetchUser()
  }

  /**
   * Accepting an invitation is the only way an account is created — there is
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

  async function logout(): Promise<void> {
    await api.post('/api/logout')
    user.value = null
  }

  return { user, initialized, fetchUser, login, acceptInvitation, logout }
})
