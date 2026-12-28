import { useQueries } from '@tanstack/react-query'
import { availableCards } from 'src/config/supportedCards'
import { useGetGithubRepos } from 'src/features/cards/api/getGithubRepos'
import { useGetHackerNews } from 'src/features/cards/api/getHackerNews'
import { useGetKickstarter } from 'src/features/cards/api/getKickstarter'
import { resolveTags } from 'src/features/cards/hooks/useSelectedTags'
import { articleTopic, globalTopic } from 'src/features/sources/articleSettings'
import { SiteAccessError } from 'src/features/sources/access'
import { articlesQuery, conferencesQuery, rssQuery } from 'src/features/sources/queries'
import { useUserPreferences } from 'src/stores/preferences'
import { combinedFeed, type FeedSource } from './merge'

export function useGetFeed(enabled = true) {
  const { cards, userCustomCards, cardsSettings, userSelectedTags, activeUserTag } =
    useUserPreferences()
  const selected = availableCards(cards, userCustomCards, 'grid')
  const active = (name: string) =>
    enabled && selected.some((card) => card.type === 'supported' && card.value === name)

  // These sources combine multiple requests. Reuse their card hooks, including ranking and filters.
  const sources = new Map<string, FeedSource>([
    ['kickstarter', useGetKickstarter(active('kickstarter'))],
    ['github', useGetGithubRepos(active('github'))],
    ['hackernews', useGetHackerNews(active('hackernews'))],
  ])
  const single = selected.filter((card) => card.type === 'rss' || !sources.has(card.value))
  const results = useQueries({
    queries: single.map(({ value: name, type, feedUrl }) => {
      if (type === 'rss') return { ...rssQuery(feedUrl || ''), enabled }
      const settings = cardsSettings[name]
      const { queryTags } = resolveTags(
        userSelectedTags,
        settings?.language ?? activeUserTag,
        articleTopic(name) ?? globalTopic
      )
      const query =
        name === 'conferences'
          ? conferencesQuery(queryTags)
          : articlesQuery(name, { tags: queryTags, sortBy: settings?.sortBy })
      return { ...query, enabled }
    }),
  })
  single.forEach((card, index) => sources.set(card.value, results[index]))
  const failed: string[] = []
  const sites = new Set<string>()
  for (const card of selected) {
    const error = sources.get(card.value)?.error
    if (error) failed.push(card.label)
    if (error instanceof SiteAccessError) sites.add(error.site)
  }
  return { ...combinedFeed(selected, sources), failed, sites: [...sites] }
}
