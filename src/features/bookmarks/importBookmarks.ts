// Modified by the Upstream project from Hackertab (Apache-2.0).
import { getSafeHttpUrl } from '../../utils/UrlUtils'
import type { BookmarkedPost } from './types'

// Keep saved titles and order, even when an export is imported more than once.
export function newBookmarks(data: unknown, saved: readonly BookmarkedPost[]): BookmarkedPost[] {
  if (!Array.isArray(data)) throw new TypeError('Expected an array of bookmarks')

  const known = new Set(saved.map(({ url }) => getSafeHttpUrl(url)))
  const additions: BookmarkedPost[] = []
  for (const item of data) {
    if (!item || typeof item !== 'object') continue
    const url = getSafeHttpUrl(item.url)
    if (!url || known.has(url) || typeof item.title !== 'string' || !item.title.trim()) continue
    known.add(url)
    additions.push({
      ...(typeof item.storyId === 'string' && item.storyId.length > 0 && item.storyId.length <= 8192
        ? { storyId: item.storyId }
        : {}),
      title: item.title.trim(),
      url,
      source: typeof item.source === 'string' ? item.source : '',
      sourceType: item.sourceType === 'rss' ? 'rss' : 'supported',
    })
  }
  return additions
}
