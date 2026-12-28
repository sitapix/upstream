import type { Tag } from 'src/config/topics'
import { useUserPreferences } from 'src/stores/preferences'
import type { CardSettingsType } from 'src/types'

export const myStack = { label: 'My Stack', value: 'myLangs' }

export function resolveTags(tags: Tag[], language: string | null, fallbackTag: Tag) {
  if (language === myStack.value && tags.length) {
    return { queryTags: tags.map((tag) => tag.value), selectedTag: myStack }
  }
  const selectedTag = tags.find((tag) => tag.value === language) ?? fallbackTag
  return { queryTags: [selectedTag.value], selectedTag }
}

export function sourceLanguage(settings: CardSettingsType | undefined, topic: string | null) {
  if (topic && settings?.languageForTopic !== topic) return topic
  return settings?.language ?? null
}

export function useSelectedTags({
  source,
  fallbackTag,
  allTopics = false,
}: {
  source: string
  fallbackTag: Tag
  allTopics?: boolean
}) {
  const cardSettings = useUserPreferences((state) => state.cardsSettings[source])
  const tags = useUserPreferences((state) => state.userSelectedTags)
  const active = useUserPreferences((state) => state.activeUserTag)
  const language = allTopics ? null : sourceLanguage(cardSettings, active)
  return { ...resolveTags(tags, language, fallbackTag), cardSettings }
}
