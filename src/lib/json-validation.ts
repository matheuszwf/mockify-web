/**
 * Validates a rule body that is meant to be JSON. Returns an error message when
 * the content type is JSON and the value is present but not parseable; returns
 * `null` when the body is valid, empty/whitespace-only, or not JSON content.
 */
export function validateJsonBody(value: string, contentType: string): string | null {
  if (!value || !value.trim()) return null
  if (!isJsonContentType(contentType)) return null
  try {
    JSON.parse(value)
    return null
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return `Invalid JSON: ${msg}`
  }
}

/** True when the media type (ignoring parameters like `; charset=…`) is `application/json`. */
function isJsonContentType(contentType: string): boolean {
  const media = (contentType ?? '').split(';')[0].trim().toLowerCase()
  return media === 'application/json'
}
