interface SanitizeStringOptions {
  trim?: boolean
  collapseWhitespace?: boolean
}

function stripControlCharacters(value: string): string {
  let output = ''
  for (const char of value) {
    const code = char.charCodeAt(0)
    const isControl =
      (code >= 0 && code <= 8) ||
      code === 11 ||
      code === 12 ||
      (code >= 14 && code <= 31) ||
      code === 127
    if (!isControl) {
      output += char
    }
  }
  return output
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.getPrototypeOf(value) === Object.prototype
  )
}

export function sanitizeString(
  value: string,
  options: SanitizeStringOptions = {},
): string {
  const { trim = true, collapseWhitespace = false } = options
  const normalized = stripControlCharacters(value.normalize('NFKC'))
  const withWhitespace = collapseWhitespace
    ? normalized.replace(/\s+/g, ' ')
    : normalized
  return trim ? withWhitespace.trim() : withWhitespace
}

export function sanitizePayload<T>(payload: T): T {
  if (typeof payload === 'string') {
    return sanitizeString(payload) as T
  }

  if (Array.isArray(payload)) {
    return payload.map((item) => sanitizePayload(item)) as T
  }

  if (isPlainObject(payload)) {
    const sanitizedEntries = Object.entries(payload).map(([key, value]) => [
      key,
      sanitizePayload(value),
    ])
    return Object.fromEntries(sanitizedEntries) as T
  }

  return payload
}

export function sanitizeRedirectPath(
  candidatePath: string | null | undefined,
  fallbackPath: string,
): string {
  if (!candidatePath) return fallbackPath

  const sanitized = sanitizeString(candidatePath)
  if (!sanitized.startsWith('/')) return fallbackPath
  if (sanitized.startsWith('//')) return fallbackPath
  if (sanitized.includes('\\')) return fallbackPath
  if (sanitized.toLowerCase().startsWith('/javascript:')) return fallbackPath

  return sanitized
}
