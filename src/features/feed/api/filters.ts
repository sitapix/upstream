import { myStack, sourceLanguage } from 'src/features/cards/hooks/useSelectedTags'
import { articleTopic } from 'src/features/sources/articleSettings'
import { githubLabels, githubViews } from 'src/features/sources/github'
import type { FilterKind, UserPreferencesState } from 'src/stores/preferences'
import type { SupportedCardType } from 'src/types'

export const hnLabels = {
  front: 'Front page',
  rising: 'Rising',
  show: 'Show HN',
  newest: 'Latest submissions',
}

type SourceFilter = { card: string; kind: FilterKind; label: string }

// Derive the controls from the same effective language and view as the requests.
// An override hidden by a dashboard topic becomes visible again under All topics.
export function dashboardFilters(selected: SupportedCardType[], state: UserPreferencesState) {
  const { activeUserTag: active, cardsSettings, userSelectedTags } = state
  const filters: SourceFilter[] = []
  const topicSources: string[] = []
  for (const { value: card, label, type } of selected) {
    if (type === 'rss') continue
    const settings = cardsSettings[card]
    const add = (kind: FilterKind, value: string) =>
      filters.push({ card, kind, label: (card === 'github' ? 'GitHub' : label) + ' · ' + value })
    if (card === 'github' || card === 'conferences' || articleTopic(card)) {
      const language = sourceLanguage(settings, active)
      const tag =
        language === myStack.value
          ? myStack
          : userSelectedTags.find((tag) => tag.value === language)
      if (tag) topicSources.push(card)
      if ((tag && language !== active) || (!tag && active)) add('language', tag?.label ?? 'Global')
    }
    if (card === 'github') {
      const view = githubViews.find((key) => key === settings?.dateRange)
      if (view && view !== 'discover') add('view', githubLabels[view])
      if (view === 'rising' && settings.under1k) add('rising', 'Under 1,000 stars')
    }
    if (card === 'hackernews') {
      const view = settings?.hnView
      if (view === 'show' || view === 'rising' || view === 'newest') add('view', hnLabels[view])
      if (view === 'rising' && settings.projectsOnly) add('rising', 'Projects only')
    }
  }
  const topic = userSelectedTags.find((tag) => tag.value === active)
  return { filters, topic, topicSources }
}
