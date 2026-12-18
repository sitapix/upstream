import type { CardSettingsType, SelectedCard, SupportedCardType } from 'src/types'
import { getSafeHttpUrl } from 'src/utils/UrlUtils'
import type { UserPreferencesState } from './preferences'

function named(entry: { value: string; label: string }) {
  return typeof entry?.value === 'string' && !!entry.value && typeof entry.label === 'string'
}

function restoreFeeds(feeds: SupportedCardType[]) {
  const valid = new Map<string, SupportedCardType>()
  for (const feed of feeds) {
    if (!named(feed) || feed.type !== 'rss' || valid.has(feed.value)) continue
    const feedUrl = getSafeHttpUrl(feed.feedUrl)
    if (!feedUrl) continue
    // Only restore feed data. Components and other render props belong to the built-in catalog.
    const { value, label } = feed
    const restored: SupportedCardType = { value, label, feedUrl, type: 'rss' }
    if (typeof feed.link === 'string') restored.link = feed.link
    if (typeof feed.icon === 'string') restored.icon = feed.icon
    valid.set(value, restored)
  }
  return [...valid.values()]
}

function restoreSettings(settings: CardSettingsType) {
  const restored: CardSettingsType = {}
  for (const key of ['language', 'sortBy', 'dateRange', 'hnView'] as const) {
    if (typeof settings[key] === 'string') restored[key] = settings[key]
  }
  for (const key of ['under1k', 'projectsOnly'] as const) {
    if (typeof settings[key] === 'boolean') restored[key] = settings[key]
  }
  return restored
}

export function restoreCards(cards: SelectedCard[], custom?: Set<string>) {
  const seen = new Set<string>()
  const restored: SelectedCard[] = []
  for (const card of cards) {
    if (typeof card?.name !== 'string' || !card.name || seen.has(card.name)) continue
    if (card.type === 'rss' && custom && !custom.has(card.name)) continue
    seen.add(card.name)
    restored.push({
      id: restored.length,
      name: card.name,
      type: card.type === 'rss' ? 'rss' : 'supported',
    })
  }
  return restored
}

// Older tabs and interrupted upgrades can leave partial snapshots. Restore data fields
// independently and never let a persisted property replace a live store action.
export function restorePreferences<T extends UserPreferencesState>(saved: unknown, current: T): T {
  if (!saved || typeof saved !== 'object') return current
  const data = saved as Partial<UserPreferencesState>
  const next = { ...current }
  if (data.theme === 'light' || data.theme === 'dark' || data.theme === 'system')
    next.theme = data.theme
  if (data.layout === 'grid' || data.layout === 'cards') next.layout = data.layout
  if (data.listingMode === 'normal' || data.listingMode === 'compact')
    next.listingMode = data.listingMode
  if (typeof data.occupation === 'string' || data.occupation === null)
    next.occupation = data.occupation
  for (const key of ['onboardingCompleted', 'openLinksNewTab', 'showReadPosts'] as const) {
    if (typeof data[key] === 'boolean') next[key] = data[key]
  }
  const columns = data.maxVisibleCards
  if (columns && Number.isSafeInteger(columns) && columns > 0) next.maxVisibleCards = columns

  if (Array.isArray(data.userSelectedTags))
    next.userSelectedTags = data.userSelectedTags.filter(named)
  if (data.activeUserTag !== undefined) {
    next.activeUserTag = next.userSelectedTags.some((tag) => tag.value === data.activeUserTag)
      ? data.activeUserTag
      : null
  }
  if (Array.isArray(data.userCustomCards)) next.userCustomCards = restoreFeeds(data.userCustomCards)
  if (Array.isArray(data.cards)) {
    const custom = new Set(next.userCustomCards.map((feed) => feed.value))
    next.cards = restoreCards(data.cards, custom)
  }
  if (
    data.cardsSettings &&
    typeof data.cardsSettings === 'object' &&
    !Array.isArray(data.cardsSettings)
  ) {
    next.cardsSettings = Object.fromEntries(
      Object.entries(data.cardsSettings)
        .filter(
          ([, settings]) => settings && typeof settings === 'object' && !Array.isArray(settings)
        )
        .map(([name, settings]) => [name, restoreSettings(settings)])
    )
  }
  return next
}
