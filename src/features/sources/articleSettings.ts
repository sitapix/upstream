import type { Tag } from 'src/config/topics'
import type { BaseEntry } from 'src/types'

// Dev.to and Medium filter upstream. Other topic-aware publishers rank locally.
export const programming = { label: 'Global', value: 'programming' }
export const globalTopic = { label: 'Global', value: '' }

export function articleTopic(source: string): Tag | undefined {
  if (source === 'medium' || source === 'devto') return programming
  if (source === 'freecodecamp') return globalTopic
}

export function articleSort(value?: string) {
  return value === 'published_at' || value === 'points_count' || value === 'comments_count'
    ? value
    : 'ranking'
}

export function orderArticles<T extends BaseEntry>(items: T[], sortBy?: string) {
  const field = articleSort(sortBy)
  return field === 'ranking' ? items : items.toSorted((a, b) => b[field] - a[field])
}

const aliases: Record<string, string> = {
  'c++': 'cpp',
  'c#': 'csharp',
  go: 'golang',
  'vue.js': 'vue',
  'artificial intelligence': 'ai',
  'machine learning': 'machinelearning',
  'ruby on rails': 'rails',
  angularjs: 'angular',
}

function topic(tag: string): string {
  return aliases[tag] || tag.replace(/[^a-z0-9]/g, '')
}

export function articleFilters(
  source: string,
  tags: string[]
): { tag: string; localTags: string[] } {
  const fallback = articleTopic(source)
  if (!fallback) return { tag: '', localTags: [] }
  const topics = (tags.length ? tags : [fallback.value]).filter(Boolean)
  if (fallback === programming && topics.length === 1) {
    const tag = topic(topics[0])
    if (tag) return { tag, localTags: [] }
  }
  return { tag: '', localTags: topics }
}

export function prioritize<T extends BaseEntry>(items: T[], tags: string[], markMatches = false) {
  if (!tags.length) return items
  const terms = [...new Set(tags.flatMap((tag) => [tag, topic(tag)]))].map((tag) => ' ' + tag + ' ')
  const matches: T[] = []
  const rest: T[] = []
  for (const item of items) {
    const text = (item.title + ' ' + (item.description || '') + ' ' + item.tags.join(' '))
      .toLowerCase()
      .replace(/[^a-z0-9+#.]+/g, ' ')
      .replace(/\.(?= |$)/g, '')
    const phrase = ' ' + text + ' '
    if (terms.some((term) => phrase.includes(term))) matches.push(item)
    else rest.push(item)
  }
  if (markMatches && rest.length)
    return matches.map((item): T => ({ ...item, topicMatch: true })).concat(rest)
  return matches.concat(rest)
}
