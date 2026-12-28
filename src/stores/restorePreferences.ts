import { retiredSources } from 'src/features/sources/retired'
import type { CardSettingsType, SelectedCard, SupportedCardType } from 'src/types'
import type { SetupDraft } from 'src/features/onboarding/types'
import { getSafeHttpUrl } from 'src/utils/UrlUtils'
import type { UserPreferencesState } from './preferences'

function named(entry: { value: string; label: string }): boolean {
  return typeof entry?.value === 'string' && !!entry.value && typeof entry.label === 'string'
}

function restoreFeeds(feeds: SupportedCardType[]): SupportedCardType[] {
  const valid = new Map<string, SupportedCardType>()
  for (const feed of feeds) {
    if (!named(feed) || feed.type !== 'rss' || valid.has(feed.value)) continue
    const feedUrl = getSafeHttpUrl(feed.feedUrl)
    if (!feedUrl) continue
    // Only restore feed data. Components and other render props belong to the built-in catalog.
    const { value, label } = feed
    const restored: SupportedCardType = { value, label, feedUrl, type: 'rss' }
    const link = getSafeHttpUrl(feed.link)
    if (link) restored.link = link
    valid.set(value, restored)
  }
  return [...valid.values()]
}

function isSettingsObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function restoreDraft(draft: SetupDraft | null | undefined): SetupDraft | null {
  if (typeof draft?.focus !== 'string' || !isSettingsObject(draft.picks)) return null
  const picks = Object.fromEntries(
    Object.entries(draft.picks)
      .filter(([, choice]) =>
        [choice?.sources, choice?.topics].every(
          (values) => Array.isArray(values) && values.every((value) => typeof value === 'string')
        )
      )
      .map(([focus, { sources, topics }]) => [
        focus,
        { sources: sources.filter((name) => !retiredSources.has(name)), topics },
      ])
  )
  return { focus: draft.focus, picks }
}

function restoreSettings(settings: CardSettingsType): CardSettingsType {
  const restored: CardSettingsType = {}
  for (const key of ['language', 'languageForTopic', 'sortBy', 'dateRange', 'hnView'] as const) {
    if (typeof settings[key] === 'string') restored[key] = settings[key]
  }
  for (const key of ['under1k', 'projectsOnly'] as const) {
    if (typeof settings[key] === 'boolean') restored[key] = settings[key]
  }
  return restored
}

export function restoreCards(cards: SelectedCard[], custom?: Set<string>): SelectedCard[] {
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

  next.setupDraft = next.onboardingCompleted ? null : restoreDraft(data.setupDraft)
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
  if (isSettingsObject(data.cardsSettings)) {
    next.cardsSettings = Object.fromEntries(
      Object.entries(data.cardsSettings)
        .filter(([, settings]) => isSettingsObject(settings))
        .map(([name, settings]) => [name, restoreSettings(settings)])
    )
  }
  return next
}
