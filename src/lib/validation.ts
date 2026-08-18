import { isAxiosError } from 'axios'

/** Laravel's 422 shape: field name to a list of messages. */
export interface ValidationErrors {
  [field: string]: string[]
}

/**
 * Pulls field errors out of a failed request, or null if it wasn't a
 * validation failure.
 *
 * Lives here rather than in the auth store because it describes how the API
 * reports errors, not anything about authentication — and keeping it out of
 * a store means stores can import it without importing each other.
 */
export function extractValidationErrors(error: unknown): ValidationErrors | null {
  if (isAxiosError(error) && error.response?.status === 422) {
    return error.response.data.errors ?? null
  }

  return null
}

/**
 * Whether a failed request means "your session ended" rather than "you may not
 * have this".
 *
 * Kept beside the validation helper for the same reason: it describes how the
 * API reports things, so any store can use it without importing another store.
 */
export function isUnauthenticated(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 401
}
