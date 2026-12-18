import type { Tag } from 'src/config/topics'
import type { SelectedCard } from 'src/types'
import type { UserPreferencesState } from './preferences'
import { restoreCards } from './restorePreferences'

// Keep the first two columns and the relative order of the user's other sources.
export function withKickstarter(cards: SelectedCard[]): SelectedCard[] {
  if (cards.some((card) => card.name === 'kickstarter')) return cards
  const next = cards.slice()
  next.splice(2, 0, { name: 'kickstarter', type: 'supported', id: 2 })
  return next.map((card, id) => ({ ...card, id }))
}

const retired = new Set(['reddit', 'indiehackers'])

// Retain custom feeds, even when their names match former built-in sources.
export function upgradeSources<
  T extends Pick<
    UserPreferencesState,
    'cards' | 'cardsSettings' | 'userSelectedTags' | 'activeUserTag' | 'occupation'
  >,
>(state: T): T {
  const cards = (state.cards || [])
    .filter((card) => card.type === 'rss' || !retired.has(card.name))
    .map((card, id) => ({ ...card, id }))
  if (state.cards?.length && !cards.length) {
    cards.push({ id: 0, name: 'github', type: 'supported' })
  }
  const cardsSettings = { ...state.cardsSettings }
  for (const name of retired) {
    if (!cards.some((card) => card.name === name)) delete cardsSettings[name]
  }

  // Old onboarding copied the first role topic to every source even with All selected.
  const github = cardsSettings.github
  if (
    state.occupation &&
    !state.activeUserTag &&
    github?.sortBy === 'published_at' &&
    !github.dateRange &&
    github.language === state.userSelectedTags?.[0]?.value
  ) {
    cardsSettings.github = { sortBy: 'ranking' }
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
  const {
    promptEngine: _provider,
    promptEngines: _providers,
    ...state
  } = saved as LegacyPreferences
  // Version 3 already added Kickstarter. Respect any subsequent removals.
  if (version >= 3) return state

  state.cards = Array.isArray(state.cards) ? restoreCards(state.cards) : []
  if (version === 0) {
    state.onboardingCompleted = true
    state.userSelectedTags = upgradeTags(state.userSelectedTags)
    state.occupation = state.onboardingResult?.title || ''
  }
  const upgraded = version === 0 || version === 1 ? upgradeSources(state) : state
  return { ...upgraded, cards: withKickstarter(upgraded.cards) }
}
