/** True when the error is an HTTP 409 response from the API. */
export const isApiConflict = (error: unknown): boolean =>
  (error as { response?: { status?: unknown } } | null | undefined)?.response
    ?.status === 409;
