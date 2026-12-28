import type { Repository } from 'src/types'
import { mergeFeeds } from '../feed/api/merge'
import { feedRows, fieldText } from './json'
import { article } from './parsers'

const hours = { daily: 24, weekly: 168, monthly: 720 }
export type GithubWindow = keyof typeof hours
export type GithubView = GithubWindow | 'discover' | 'rising'
export const githubViews: GithubView[] = ['discover', 'rising', 'daily', 'weekly', 'monthly']

// Reuse the same cached searches across views to conserve GitHub's API quota.
export function listsForView(view: GithubView): GithubWindow[] {
  if (view === 'discover') return ['weekly', 'monthly']
  if (view === 'rising') return ['daily', 'weekly']
  return [view]
}

export const githubLabels: Record<GithubView, string> = {
  discover: 'Discover',
  rising: 'Rising',
  daily: '24 hours',
  weekly: '7 days',
  monthly: '30 days',
}

const languages = new Set(
  'c c++ c# clojure cobol css dart elixir erlang go html java javascript kotlin lua objective-c perl php powershell python r ruby rust shell solidity swift typescript'.split(
    ' '
  )
)
const githubAliases: Record<string, string> = {
  objectivec: 'objective-c',
  bash: 'shell',
  ios: 'swift',
  swiftui: 'swift',
  android: 'kotlin',
  flutter: 'dart',
}

export function githubFilters(tags: string[]): { tag: string; localTags: string[] } {
  const language = tags.length === 1 ? githubAliases[tags[0]] || tags[0] : ''
  if (languages.has(language)) return { tag: language, localTags: [] }
  const localTags = tags
    .filter((tag) => tag && tag !== 'global')
    .flatMap((tag) =>
      tag === 'webdev' || tag === 'frontend'
        ? [tag, 'javascript', 'typescript', 'html', 'css']
        : [tag]
    )
  return { tag: '', localTags }
}

export function githubSearchUrl(language = '', now = Date.now(), window: GithubWindow = 'monthly') {
  const cutoff = new Date(now - hours[window] * 3600000).toISOString().slice(0, 19) + 'Z'
  const filters = ['created:>=' + cutoff, 'stars:>=5', 'fork:false', 'archived:false']
  if (language) filters.push('language:' + language)
  const params = new URLSearchParams({
    q: filters.join(' '),
    sort: 'stars',
    order: 'desc',
    per_page: '30',
  })
  return 'https://api.github.com/search/repositories?' + params
}

function validCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

export function parseGithubSearch(response: unknown): Repository[] {
  const items = response && typeof response === 'object' && 'items' in response && response.items
  return feedRows(items, 'GitHub').flatMap((repo) => {
    const title = fieldText(repo.full_name)
    if (repo.archived || repo.fork || !/^[\w.-]+\/[\w.-]+$/.test(title)) return []
    if (!validCount(repo.stargazers_count) || !validCount(repo.forks_count)) return []
    const language = fieldText(repo.language)
    return {
      ...article('github', 'https://github.com/' + title, title, fieldText(repo.created_at)),
      technology: language,
      description: fieldText(repo.description),
      tags: language ? [language] : [],
      stars_count: repo.stargazers_count,
      points_count: repo.stargazers_count,
      forks_count: repo.forks_count,
    }
  })
}

// Interleave the newest and most popular results without repeating projects.
export function discoverRepos(lists: Repository[][]) {
  return mergeFeeds(lists, (repo) => repo.url.toLowerCase())
}
