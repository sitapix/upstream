import type { Tag } from 'src/config/topics'
import type { UserPreferencesState } from './preferences'
import { restoreCards } from './restorePreferences'

const retired = new Set([
  'reddit',
  'indiehackers',
  'kickstarter',
  'handmade',
  'hackaday',
  'terminaltrove',
  'crowdsupply',
  'hashnode',
])

export function upgradeReadHistory(saved: unknown) {
  const ids = (saved as { readPostIds?: unknown } | undefined)?.readPostIds
  if (!Array.isArray(ids)) return {}
  return {
    readPostIds: ids.filter((id) => typeof id === 'string' && !retired.has(id.split(':', 1)[0])),
  }
}

// Retain custom feeds, even when their names match former built-in sources.
export function upgradeSources<
  T extends Pick<
    UserPreferencesState,
    'cards' | 'cardsSettings' | 'userSelectedTags' | 'activeUserTag' | 'occupation'
  >,
>(state: T, legacy = true): T {
  const cards = (state.cards || [])
    .filter((card) => card.type === 'rss' || !retired.has(card.name))
    .map((card, id) => ({ ...card, id }))
  // Don't subscribe someone to another publisher if all of their sources were retired.
  if (
    cards.length === 1 &&
    cards[0].type === 'supported' &&
    cards[0].name === 'ai' &&
    state.cards.length > 1
  ) {
    cards.pop()
  }
  const cardsSettings = { ...state.cardsSettings }
  for (const name of retired) {
    if (!cards.some((card) => card.name === name)) delete cardsSettings[name]
  }

  // Old onboarding copied the first role topic to every source even with All selected.
  const github = cardsSettings.github
  if (
    legacy &&
    state.occupation &&
    !state.activeUserTag &&
    github?.sortBy === 'published_at' &&
    !github.dateRange &&
    github.language === state.userSelectedTags?.[0]?.value
  ) {
    cardsSettings.github = { sortBy: 'ranking' }
  }
  if (github?.dateRange === 'new' || github?.sortBy === 'stars_in_range') {
    cardsSettings.github = { ...github }
    if (github.dateRange === 'new') cardsSettings.github.dateRange = 'monthly'
    if (github.sortBy === 'stars_in_range') cardsSettings.github.sortBy = 'ranking'
  }
  return { ...state, cards, cardsSettings }
}

const legacyTags: Record<string, string> = {
  'artificial-intelligence': 'artificial intelligence',
  'machine-learning': 'machine learning',
  cpp: 'c++',
  csharp: 'c#',
  'data-science': 'data science',
  'objective-c': 'objectivec',
}

function upgradeTags(tags: unknown): Tag[] {
  if (!Array.isArray(tags)) return []
  return tags
    .filter((tag) => typeof tag === 'string')
    .map((tag) => {
      const value = Object.hasOwn(legacyTags, tag) ? legacyTags[tag] : tag
      return { label: value.charAt(0).toUpperCase() + value.slice(1), value }
    })
}

type LegacyPreferences = UserPreferencesState & {
  promptEngine?: string
  promptEngines?: unknown[]
  onboardingResult?: { title: string }
}

export function migratePreferences(saved: unknown, version: number): Partial<UserPreferencesState> {
  if (!saved || typeof saved !== 'object') return {}
  const {
    promptEngine: _provider,
    promptEngines: _providers,
    ...state
  } = saved as LegacyPreferences
  state.cards = Array.isArray(state.cards) ? restoreCards(state.cards) : []
  if (version === 0) {
    state.onboardingCompleted = true
    state.userSelectedTags = upgradeTags(state.userSelectedTags)
    state.occupation = state.onboardingResult?.title || ''
  }
  return upgradeSources(state, version < 2)
}
