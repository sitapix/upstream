import { useQueries } from '@tanstack/react-query'
import { articleSort, orderArticles } from 'src/features/sources/articleSettings'
import { isProjectPost, rankRising } from 'src/features/sources/pace'
import { articlesQuery } from 'src/features/sources/queries'
import { useUserPreferences } from 'src/stores/preferences'

export const hnViews = ['front', 'rising', 'show', 'newest'] as const
const pages = {
  front: [''],
  rising: ['', 'newest', 'show', 'shownew'],
  show: ['show'],
  newest: ['newest'],
}

export function useGetHackerNews(enabled: boolean) {
  const settings = useUserPreferences((state) => state.cardsSettings.hackernews)
  const view = hnViews.find((key) => key === settings?.hnView) || 'front'
  const projectsOnly = settings?.projectsOnly ?? false
  const selected = pages[view]
  const results = useQueries({
    queries: enabled ? selected.map((page) => articlesQuery('hackernews', { page })) : [],
  })
  const items = results.flatMap((result) => result.data || [])
  const sortBy = articleSort(settings?.sortBy)
  const ranked = view === 'rising' ? rankRising(items) : orderArticles(items, sortBy)
  const data = view === 'rising' && projectsOnly ? ranked.filter(isProjectPost) : ranked
  const isLoading = !data.length && (!enabled || results.some((result) => result.isLoading))
  const failed = results.filter((result) => result.isError)
  return {
    data,
    isLoading,
    partial: failed.length > 0 && failed.length < results.length,
    error: !isLoading && !items.length ? failed[0]?.error : null,
    view,
    sortBy,
    projectsOnly,
  }
}
