// Modified by the Upstream project from Hackertab (Apache-2.0).
export const getSafeHttpUrl = (value: unknown): string | null => {
  if (typeof value !== 'string') {
    return null
  }

  try {
    const url = new URL(value)
    if (url.username || url.password) return null
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null
  } catch {
    return null
  }
}
