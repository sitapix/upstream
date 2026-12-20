import type { Tag } from 'src/config/topics'
import { articleTopic } from 'src/features/sources/articleSettings'
import type {
  CardSettingsType,
  Layout,
  ListingMode,
  SelectedCard,
  SupportedCardType,
  Theme,
} from 'src/types'
import { restoreCards, restorePreferences } from './restorePreferences'
import { createSharedStore } from './sharedStore'
import { migratePreferences, withKickstarter } from './upgradeSources'

type GeneralPreferences = {
  layout: Layout
  theme: Theme
  openLinksNewTab: boolean
  listingMode: ListingMode
  maxVisibleCards: number
  showReadPosts: boolean
}

export type UserPreferencesState = GeneralPreferences & {
  userSelectedTags: Tag[]
  activeUserTag: string | null
  onboardingCompleted: boolean
  occupation: string | null
  cards: SelectedCard[]
  cardsSettings: Record<string, CardSettingsType>
  userCustomCards: SupportedCardType[]
}

type OnboardingPreset = { value: string; tags: Tag[]; language?: string }

type UserPreferencesStoreActions = {
  setLayout: (layout: Layout) => void
  setTheme: (theme: Theme) => void
  setOpenLinksNewTab: (openLinksNewTab: boolean) => void
  setListingMode: (listingMode: ListingMode) => void
  addCard: (name: string, kind: SelectedCard['type']) => void
  removeCard: (name: string) => void
  addFeed: (feed: SupportedCardType) => void
  deleteFeed: (name: string) => void
  setActiveUserTag: (tag: string | null) => void
  followTag: (tag: Tag) => void
  unfollowTag: (tag: Tag) => void
  setMaxVisibleCards: (maxVisibleCards: number) => void
  setCardSettings: (card: string, settings: CardSettingsType) => void
  completeOnboarding: (preset: OnboardingPreset, cards: SelectedCard[]) => void
  updateCardOrder: (prevIndex: number, newIndex: number) => void
  setShowReadPosts: (value: boolean) => void
}

// Cards inherit the dashboard topic unless the user chooses a per-source override.
function clearCardTopics(
  state: UserPreferencesState,
  removed?: string
): Record<string, CardSettingsType> {
  const settings = { ...state.cardsSettings }
  for (const [name, { language, ...other }] of Object.entries(settings)) {
    if (language === undefined || (removed !== undefined && language !== removed)) continue
    if (Object.keys(other).length) settings[name] = other
    else delete settings[name]
  }
  return settings
}

type Preferences = UserPreferencesState & UserPreferencesStoreActions
type PreferenceEdit =
  | { type: 'preference'; patch: Partial<GeneralPreferences> }
  | { type: 'add'; name: string; kind: SelectedCard['type']; feed?: SupportedCardType }
  | { type: 'remove'; name: string; deleteFeed?: boolean }
  | { type: 'move'; source: string; target: string; after: boolean }
  | { type: 'settings'; card: string; settings: CardSettingsType }
  | { type: 'topic'; tag: string | null }
  | { type: 'follow'; tag: Tag }
  | { type: 'unfollow'; value: string }
  | ({ type: 'onboard'; cards: SelectedCard[] } & OnboardingPreset)

function editPreferences(
  state: UserPreferencesState,
  edit: PreferenceEdit
): Partial<UserPreferencesState> {
  switch (edit.type) {
    case 'preference':
      return edit.patch
    case 'add': {
      const { name, kind, feed } = edit
      if (state.cards.some((card) => card.name === name)) return state
      const feeds = state.userCustomCards
      if (feed && feeds.some((c) => c.value === name || c.feedUrl === feed.feedUrl)) return state
      if (kind === 'rss' && !feed && !feeds.some((c) => c.value === name)) return state
      return {
        cards: [...state.cards, { name, type: kind, id: state.cards.length }],
        userCustomCards: feed ? [...feeds, feed] : feeds,
      }
    }
    case 'remove':
      return {
        cards: restoreCards(state.cards.filter((card) => card.name !== edit.name)),
        userCustomCards: edit.deleteFeed
          ? state.userCustomCards.filter((feed) => feed.value !== edit.name)
          : state.userCustomCards,
      }
    case 'move': {
      // A concurrent insertion or removal can change both numeric positions.
      const moved = state.cards.find((card) => card.name === edit.source)
      const cards = state.cards.filter((card) => card.name !== edit.source)
      const target = cards.findIndex((card) => card.name === edit.target)
      if (!moved || target < 0) return state
      cards.splice(target + Number(edit.after), 0, moved)
      return { cards: restoreCards(cards) }
    }
    case 'settings':
      return {
        cardsSettings: {
          ...state.cardsSettings,
          [edit.card]: { ...state.cardsSettings[edit.card], ...edit.settings },
        },
      }
    case 'topic':
      return { activeUserTag: edit.tag, cardsSettings: clearCardTopics(state) }
    case 'follow':
      return state.userSelectedTags.some((t) => t.value === edit.tag.value)
        ? state
        : { userSelectedTags: [...state.userSelectedTags, edit.tag] }
    case 'unfollow':
      return {
        cardsSettings: clearCardTopics(state, edit.value),
        activeUserTag: state.activeUserTag === edit.value ? null : state.activeUserTag,
        userSelectedTags: state.userSelectedTags.filter((tag) => tag.value !== edit.value),
      }
    case 'onboard': {
      const { value, language, cards, tags } = edit
      const cardsSettings = clearCardTopics(state)
      if (language) {
        for (const { name } of cards) {
          if (name === 'github' || name === 'hackernews' || name === 'kickstarter') continue
          cardsSettings[name] = { ...cardsSettings[name], sortBy: 'published_at' }
          if (articleTopic(name)) cardsSettings[name].language = language
        }
      }
      return {
        occupation: value,
        userSelectedTags: tags,
        activeUserTag: null,
        cards,
        cardsSettings,
        onboardingCompleted: true,
      }
    }
  }
}

export const useUserPreferences = createSharedStore<Preferences, PreferenceEdit>(
  (send, get) => ({
    userSelectedTags: [{ value: 'javascript', label: 'Javascript' }],
    occupation: null,
    activeUserTag: null,
    layout: 'cards',
    cardsSettings: {},
    maxVisibleCards: 4,
    theme: 'dark',
    onboardingCompleted: false,
    listingMode: 'normal',
    openLinksNewTab: true,
    cards: withKickstarter([
      { id: 0, name: 'github', type: 'supported' },
      { id: 1, name: 'hackernews', type: 'supported' },
      { id: 2, name: 'ai', type: 'supported' },
      { id: 3, name: 'producthunt', type: 'supported' },
    ]),
    userCustomCards: [],
    showReadPosts: true,

    setLayout: (layout) => send({ type: 'preference', patch: { layout } }),
    setListingMode: (listingMode) => send({ type: 'preference', patch: { listingMode } }),
    setTheme: (theme) => send({ type: 'preference', patch: { theme } }),
    setOpenLinksNewTab: (openLinksNewTab) =>
      send({ type: 'preference', patch: { openLinksNewTab } }),
    setMaxVisibleCards: (maxVisibleCards) =>
      send({ type: 'preference', patch: { maxVisibleCards } }),
    setShowReadPosts: (showReadPosts) => send({ type: 'preference', patch: { showReadPosts } }),
    addCard: (name, kind) => send({ type: 'add', name, kind }),
    removeCard: (name) => send({ type: 'remove', name }),
    addFeed: (feed) => send({ type: 'add', name: feed.value, kind: 'rss', feed }),
    deleteFeed: (name) => send({ type: 'remove', name, deleteFeed: true }),
    completeOnboarding: ({ value, tags, language }, cards) =>
      send({ type: 'onboard', value, tags, language, cards }),
    setActiveUserTag: (tag) => send({ type: 'topic', tag }),
    setCardSettings: (card, settings) => send({ type: 'settings', card, settings }),
    updateCardOrder: (prev, next) => {
      const { cards } = get()
      if (prev === next || !cards[prev] || !cards[next]) return
      send({ type: 'move', source: cards[prev].name, target: cards[next].name, after: prev < next })
    },
    followTag: (tag) => send({ type: 'follow', tag }),
    unfollowTag: ({ value }) => send({ type: 'unfollow', value }),
  }),
  {
    name: 'preferences_storage',
    version: 5,
    reduce: editPreferences,
    merge: restorePreferences,
    migrate: migratePreferences,
  }
)

export function moveSource(source: string, target: string): void {
  // Saved layouts may also contain sources unavailable in this version.
  const { cards, updateCardOrder } = useUserPreferences.getState()
  updateCardOrder(
    cards.findIndex((card) => card.name === source),
    cards.findIndex((card) => card.name === target)
  )
}

export function useCompactMode(): boolean {
  return useUserPreferences((state) => state.listingMode === 'compact')
}
