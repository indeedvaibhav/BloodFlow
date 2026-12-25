const API_ROOT = (
  import.meta.env.VITE_API_BASE_URL || "/api/v1"
).replace(/\/+$/, "")
const TOKEN_KEY = "bloodflow.accessToken"

export type ApiErrorPayload = {
  timestamp?: string
  status?: number
  error?: string
  message?: string
  fieldErrors?: Record<string, string>
}

export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly fieldErrors?: Record<string, string>
  readonly isNetworkError: boolean

  constructor(
    message: string,
    status: number,
    options?: {
      code?: string
      fieldErrors?: Record<string, string>
      isNetworkError?: boolean
    },
  ) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = options?.code
    this.fieldErrors = options?.fieldErrors
    this.isNetworkError = options?.isNetworkError ?? false
  }
}

type UnauthorizedListener = () => void
let onUnauthorized: UnauthorizedListener | null = null

export function setUnauthorizedListener(listener: UnauthorizedListener | null) {
  onUnauthorized = listener
}

export function getAccessToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setAccessToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token)
    } else {
      sessionStorage.removeItem(TOKEN_KEY)
    }
  } catch {
    // Ignore storage access errors
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean; suppressUnauthorizedEvent?: boolean } = {},
): Promise<T> {
  const { skipAuth = false, suppressUnauthorizedEvent = false, headers, ...rest } = options
  const token = skipAuth ? null : getAccessToken()

  let response: Response
  try {
    response = await fetch(`${API_ROOT}${path}`, {
      ...rest,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    })
  } catch {
    throw new ApiError(
      "Unable to reach BloodFlow right now. Check your connection and make sure the backend is running.",
      0,
      { isNetworkError: true },
    )
  }

  const rawText = await response.text()
  let body: unknown = null
  if (rawText) {
    try {
      body = JSON.parse(rawText)
    } catch {
      body = null
    }
  }

  if (!response.ok) {
    const payload = body as ApiErrorPayload | null
    const message =
      payload?.message ||
      (response.status === 401
        ? "Your session has expired. Please log in again."
        : response.status === 403
          ? "You do not have permission to perform this action."
          : response.status === 404
            ? "The requested resource was not found."
            : response.status === 409
              ? "This action conflicts with the current state. Please refresh and try again."
              : `Request failed (${response.status})`)

    if (response.status === 401 && !skipAuth && !suppressUnauthorizedEvent && token) {
      onUnauthorized?.()
    }

    throw new ApiError(message, response.status, {
      code: payload?.error,
      fieldErrors: payload?.fieldErrors,
    })
  }

  return body as T
}
