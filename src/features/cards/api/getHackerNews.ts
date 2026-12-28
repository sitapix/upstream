import { useQuery } from '@tanstack/react-query'
import { articleSort } from 'src/features/sources/articleSettings'
import { isProjectPost, rankRising } from 'src/features/sources/pace'
import { hackerNewsQuery } from 'src/features/sources/queries'
import { useUserPreferences } from 'src/stores/preferences'

export const hnViews = ['front', 'rising', 'show', 'newest'] as const

export function useGetHackerNews(enabled: boolean) {
  const settings = useUserPreferences((state) => state.cardsSettings.hackernews)
  const view = hnViews.find((key) => key === settings?.hnView) || 'front'
  const projectsOnly = settings?.projectsOnly ?? false
  const page = view === 'rising' ? 'front' : view
  const {
    data: items = [],
    isLoading,
    error,
    dataUpdatedAt,
    isFetching,
  } = useQuery({ ...hackerNewsQuery(page), enabled })
  const sortBy = articleSort(settings?.sortBy)
  const ranked = view === 'rising' ? rankRising(items) : items
  const data = view === 'rising' && projectsOnly ? ranked.filter(isProjectPost) : ranked
  return {
    scope: ['hackernews', view, view === 'rising' && projectsOnly],
    dataUpdatedAt: isFetching ? 0 : dataUpdatedAt,
    data,
    isLoading: !enabled || isLoading,
    error,
    view,
    sortBy,
    order: { sortBy: view === 'rising' ? undefined : sortBy },
    projectsOnly,
  }
}
