// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useQueries } from '@tanstack/react-query'
import { prioritize } from 'src/features/sources/articleSettings'
import {
  discoverRepos,
  githubFilters,
  githubViews,
  listsForView,
} from 'src/features/sources/github'
import { rankRising } from 'src/features/sources/pace'
import { reposQuery } from 'src/features/sources/queries'
import { useInitialBatch } from '../hooks/useInitialBatch'
import { useSelectedTags } from '../hooks/useSelectedTags'

export const GLOBAL_TAG = { label: 'Global', value: 'global' }

export function useGetGithubRepos(enabled: boolean, allTopics = false) {
  const { queryTags, selectedTag, cardSettings } = useSelectedTags({
    source: 'github',
    fallbackTag: GLOBAL_TAG,
    allTopics,
  })
  const view = githubViews.find((key) => key === cardSettings?.dateRange) ?? 'discover'
  const lists = listsForView(view)
  const under1k = cardSettings?.under1k ?? false
  const { tag, localTags } = githubFilters(queryTags)

  // Each view reuses the same per-list cache. A slow or rate-limited list
  // doesn't hold up the rest of the card or the combined feed.
  const results = useQueries({
    queries: enabled ? lists.map((list) => reposQuery(tag, list)) : [],
  })
  const groups = results.map((result) => result.data || [])
  const data =
    view === 'rising'
      ? rankRising(groups.flat()).filter((repo) => !under1k || repo.stars_count < 1000)
      : discoverRepos(groups)
  const sort = cardSettings?.sortBy
  const sortBy = sort === 'stars_count' || sort === 'forks_count' ? sort : 'ranking'
  if (view !== 'rising' && sortBy !== 'ranking')
    data.sort((a, b) => (b[sortBy] || 0) - (a[sortBy] || 0))

  const pending = results.some((result) => result.isLoading)
  const batching = useInitialBatch(data.length > 0 && pending)
  const isLoading = batching || (!data.length && (!enabled || pending))
  const unavailable = lists.filter((_, i) => results[i]?.isError)
  return {
    scope: ['github', view, view === 'rising' && under1k, ...queryTags],
    dataUpdatedAt:
      results.length && results.every((result) => result.isSuccess && !result.isFetching)
        ? Math.max(...results.map((result) => result.dataUpdatedAt))
        : 0,
    selectedTag,
    under1k,
    view,
    sortBy,
    data: prioritize(data, localTags),
    isLoading,
    unavailable,
    error: isLoading || data.length ? null : results.find((result) => result.error)?.error,
  }
}
