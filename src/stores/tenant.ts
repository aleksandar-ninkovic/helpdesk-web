import { defineStore } from 'pinia'
import { ref } from 'vue'
import { isAxiosError } from 'axios'
import api from '@/lib/api'

export interface Tenant {
  name: string
  slug: string
}

export const useTenantStore = defineStore('tenant', () => {
  /** The resolved tenant, or null on the central domain. */
  const tenant = ref<Tenant | null>(null)
  /** The subdomain doesn't correspond to any tenant (API answered 404). */
  const unknown = ref(false)
  /** Distinguishes "not looked up yet" from "looked up, no tenant". */
  const initialized = ref(false)

  async function fetch(): Promise<void> {
    try {
      const { data } = await api.get<Tenant | ''>('/api/tenant')

      // The central domain answers 204, which axios surfaces as an empty
      // body rather than null.
      tenant.value = data === '' ? null : (data as Tenant)
      unknown.value = false
    } catch (error) {
      tenant.value = null
      unknown.value = isAxiosError(error) && error.response?.status === 404
    } finally {
      initialized.value = true
    }
  }

  return { tenant, unknown, initialized, fetch }
})
