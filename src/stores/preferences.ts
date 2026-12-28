// Modified by the Upstream project from Hackertab (Apache-2.0).
import { addTopics, type Tag } from 'src/config/topics'
import type { SetupDraft } from 'src/features/onboarding/types'
import { articleTopic } from 'src/features/sources/articleSettings'
import type {
  CardSettingsType,
  Layout,
  ListingMode,
  SelectedCard,
  SupportedCardType,
  Theme,
} from 'src/types'
import { retiredSources } from 'src/features/sources/retired'
import { restoreCards, restoreDraft, restorePreferences } from './restorePreferences'
import { createSharedStore } from './sharedStore'
import { showToast } from './ui'
import { migratePreferences, retainedCards } from './upgradeSources'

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
  setupDraft: SetupDraft | null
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
  removeCard: (name: string, label?: string) => void
  addFeed: (feed: SupportedCardType) => void
  deleteFeed: (name: string) => void
  clearFilters: (cards: string[], options?: FilterReset) => void
  setActiveUserTag: (tag: string | null) => void
  followTag: (tag: Tag) => void
  unfollowTag: (tag: Tag) => void
  updateTopics: (tags: Tag[], follow: boolean) => void
  saveSetupDraft: (draft: SetupDraft) => void
  setMaxVisibleCards: (maxVisibleCards: number) => void
  setCardSettings: (card: string, settings: CardSettingsType) => void
  completeOnboarding: (preset: OnboardingPreset, cards: SelectedCard[]) => void
  updateCardOrder: (prevIndex: number, newIndex: number) => void
  setShowReadPosts: (value: boolean) => void
}

// Forget saved languages only when the corresponding topics are removed or a preset is applied.
function clearCardTopics(
  state: UserPreferencesState,
  removed?: Set<string>
): Record<string, CardSettingsType> {
  const settings = { ...state.cardsSettings }
  for (const [name, { language, languageForTopic, ...other }] of Object.entries(settings)) {
    if (languageForTopic && removed?.has(languageForTopic)) settings[name] = { ...other, language }
    if (language === undefined || (removed && !removed.has(language))) continue
    if (Object.keys(other).length) settings[name] = other
    else delete settings[name]
  }
  return settings
}

export type FilterKind = 'language' | 'view' | 'rising'

type FilterReset = { kind?: FilterKind; keepViews?: boolean }

type TopicUndo = {
  removed: { tag: Tag; index: number }[]
  active: string | null
  languages: { card: string; language?: string; languageForTopic?: string; after?: string }[]
}

type Preferences = UserPreferencesState & UserPreferencesStoreActions
type PreferenceEdit =
  | { type: 'preference'; patch: Partial<GeneralPreferences> }
  | {
      type: 'add'
      name: string
      kind: SelectedCard['type']
      feed?: SupportedCardType
      index?: number
    }
  | { type: 'remove'; name: string; deleteFeed?: boolean }
  | { type: 'move'; source: string; target: string; after: boolean }
  | { type: 'settings'; card: string; settings: CardSettingsType }
  | ({ type: 'clearFilters'; cards: string[] } & FilterReset)
  | ({ type: 'restoreTopics' } & TopicUndo)
  | { type: 'topic'; tag: string | null }
  | { type: 'follow'; tag: Tag }
  | { type: 'unfollow'; value: string }
  | { type: 'topics'; tags: Tag[]; follow: boolean }
  | { type: 'draft'; draft: SetupDraft }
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
      const cards = [...state.cards]
      cards.splice(edit.index ?? cards.length, 0, { name, type: kind, id: cards.length })
      return {
        cards: restoreCards(cards),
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
    case 'settings': {
      const next = { ...state.cardsSettings[edit.card], ...edit.settings }
      if ('language' in edit.settings) {
        // A choice made inside a temporary topic takes effect immediately.
        if (state.activeUserTag) next.languageForTopic = state.activeUserTag
        else delete next.languageForTopic
      }
      return {
        cardsSettings: {
          ...state.cardsSettings,
          [edit.card]: next,
        },
      }
    }
    case 'clearFilters': {
      const cardsSettings = { ...state.cardsSettings }
      for (const name of edit.cards) {
        const settings = { ...cardsSettings[name] }
        if (!edit.kind || edit.kind === 'language') {
          delete settings.language
          delete settings.languageForTopic
        }
        if ((!edit.kind && !edit.keepViews) || edit.kind === 'view') {
          delete settings.hnView
          delete settings.dateRange
        }
        if (!edit.kind || edit.kind === 'rising') {
          delete settings.projectsOnly
          delete settings.under1k
        }
        if (Object.keys(settings).length) cardsSettings[name] = settings
        else delete cardsSettings[name]
      }
      return { cardsSettings, activeUserTag: edit.kind ? state.activeUserTag : null }
    }
    case 'restoreTopics': {
      // Replay just what removal changed, retaining later selections and other settings.
      const userSelectedTags = [...state.userSelectedTags]
      const selected = new Set(userSelectedTags.map((tag) => tag.value))
      for (const { tag, index } of edit.removed) {
        if (!selected.has(tag.value)) userSelectedTags.splice(index, 0, tag)
        selected.add(tag.value)
      }
      const activeUserTag = state.activeUserTag ?? edit.active
      const cardsSettings = { ...state.cardsSettings }
      for (const { card, language, languageForTopic, after } of edit.languages) {
        const current = cardsSettings[card]
        if (current?.language !== after || current?.languageForTopic || language === undefined)
          continue
        cardsSettings[card] = {
          ...current,
          language,
          ...(languageForTopic === activeUserTag && { languageForTopic }),
        }
      }
      return { userSelectedTags, activeUserTag, cardsSettings }
    }
    case 'topic': {
      const cardsSettings = { ...state.cardsSettings }
      for (const [name, settings] of Object.entries(cardsSettings)) {
        if (!settings.languageForTopic) continue
        const next = { ...settings }
        delete next.languageForTopic
        cardsSettings[name] = next
      }
      return { activeUserTag: edit.tag, cardsSettings }
    }
    case 'follow':
      return state.userSelectedTags.some((t) => t.value === edit.tag.value)
        ? state
        : { userSelectedTags: [...state.userSelectedTags, edit.tag] }
    case 'unfollow':
    case 'topics': {
      if (edit.type === 'topics' && edit.follow) {
        return { userSelectedTags: addTopics(state.userSelectedTags, edit.tags) }
      }
      const removed = new Set(
        edit.type === 'unfollow' ? [edit.value] : edit.tags.map((tag) => tag.value)
      )
      const userSelectedTags = state.userSelectedTags.filter((tag) => !removed.has(tag.value))
      if (!userSelectedTags.length) removed.add('myLangs')
      return {
        cardsSettings: clearCardTopics(state, removed),
        activeUserTag: removed.has(state.activeUserTag ?? '') ? null : state.activeUserTag,
        userSelectedTags,
      }
    }
    case 'draft':
      return state.onboardingCompleted ? state : { setupDraft: edit.draft }
    case 'onboard': {
      const { value, language, cards, tags } = edit
      const cardsSettings = clearCardTopics(state)
      if (language && tags.some((tag) => tag.value === language)) {
        for (const { name } of cards) {
          if (articleTopic(name)) {
            cardsSettings[name] = { sortBy: 'published_at', ...cardsSettings[name], language }
          }
        }
      }
      const nextCards = [...cards, ...state.cards.filter((card) => card.type === 'rss')]
      const combined = state.cards.find((card) => card.type === 'supported' && card.name === 'ai')
      if (state.onboardingCompleted && combined) nextCards.splice(combined.id, 0, combined)
      return {
        occupation: value,
        userSelectedTags: tags,
        activeUserTag: null,
        cards: restoreCards(nextCards),
        setupDraft: null,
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
    setupDraft: null,
    listingMode: 'normal',
    openLinksNewTab: true,
    cards: [
      { id: 0, name: 'github', type: 'supported' },
      { id: 1, name: 'hackernews', type: 'supported' },
      { id: 2, name: 'ai', type: 'supported' },
      { id: 3, name: 'freecodecamp', type: 'supported' },
    ],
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
    removeCard: (name, label) => {
      const card = get().cards.find((item) => item.name === name)
      if (!card) return
      send({ type: 'remove', name })
      if (label)
        showToast(label + ' removed', 'info', () =>
          send({ type: 'add', name, kind: card.type, index: card.id })
        )
    },
    addFeed: (feed) => send({ type: 'add', name: feed.value, kind: 'rss', feed }),
    deleteFeed: (name) => send({ type: 'remove', name, deleteFeed: true }),
    completeOnboarding: ({ value, tags, language }, cards) =>
      send({ type: 'onboard', value, tags, language, cards }),
    clearFilters: (cards, options) => send({ type: 'clearFilters', cards, ...options }),
    setActiveUserTag: (tag) => send({ type: 'topic', tag }),
    setCardSettings: (card, settings) => send({ type: 'settings', card, settings }),
    updateCardOrder: (prev, next) => {
      const { cards } = get()
      if (prev === next || !cards[prev] || !cards[next]) return
      send({ type: 'move', source: cards[prev].name, target: cards[next].name, after: prev < next })
    },
    followTag: (tag) => send({ type: 'follow', tag }),
    unfollowTag: ({ value }) => send({ type: 'unfollow', value }),
    updateTopics: (tags, follow) => {
      const before = get()
      send({ type: 'topics', tags, follow })
      if (follow) return
      const after = get()
      const remaining = new Set(after.userSelectedTags.map((tag) => tag.value))
      const removed = before.userSelectedTags.flatMap((tag, index) =>
        remaining.has(tag.value) ? [] : [{ tag, index }]
      )
      if (!removed.length) return
      const active = before.activeUserTag !== after.activeUserTag ? before.activeUserTag : null
      const languages = Object.entries(before.cardsSettings).flatMap(
        ([card, { language, languageForTopic }]) => {
          const next = after.cardsSettings[card]
          if (language === next?.language && languageForTopic === next?.languageForTopic) return []
          return [{ card, language, languageForTopic, after: next?.language }]
        }
      )
      const message =
        removed.length === 1
          ? removed[0].tag.label + ' removed'
          : removed.length + ' topics removed'
      showToast(message, 'info', () => send({ type: 'restoreTopics', removed, active, languages }))
    },
    saveSetupDraft: (draft) => send({ type: 'draft', draft }),
  }),
  {
    name: 'preferences_storage',
    version: 8,
    // A 2.3 tab may have closed after recording an edit but before saving its snapshot.
    migrateEditsFrom: 6,
    migrateEdit(edit) {
      if (edit.type === 'add' && edit.kind !== 'rss' && retiredSources.has(edit.name)) return
      if (edit.type === 'settings' && retiredSources.has(edit.card)) return
      if (edit.type === 'onboard' && Array.isArray(edit.cards)) {
        return { ...edit, cards: retainedCards(restoreCards(edit.cards)) }
      }
      if (edit.type === 'draft') {
        const draft = restoreDraft(edit.draft)
        return draft ? { ...edit, draft } : undefined
      }
      return edit
    },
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
