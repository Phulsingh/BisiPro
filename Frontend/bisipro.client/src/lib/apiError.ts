import { isAxiosError } from "axios"

/**
 * Picks the message the API sent with a failed request, so the user sees
 * "Only JPG and PNG images are allowed." instead of "status code 400".
 * Unhandled server errors use PascalCase keys, hence `Error`.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError<{ error?: string; Error?: string }>(error)) {
    if (!error.response) return "We could not reach the server. Please check your connection and try again."
    if (error.response.status >= 500) return fallback
    return error.response.data?.error || error.response.data?.Error || fallback
  }

  return fallback
}
