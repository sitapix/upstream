import type { Tag } from 'src/config/topics'
import { useUserPreferences } from 'src/stores/preferences'

export const myStack = { label: 'My Stack', value: 'myLangs' }

export function resolveTags(tags: Tag[], language: string | null, fallbackTag: Tag) {
  if (language === myStack.value && tags.length) {
    return { queryTags: tags.map((tag) => tag.value), selectedTag: myStack }
  }
  const selectedTag = tags.find((tag) => tag.value === language) ?? fallbackTag
  return { queryTags: [selectedTag.value], selectedTag }
}

export function useSelectedTags({ source, fallbackTag }: { source: string; fallbackTag: Tag }) {
  const cardSettings = useUserPreferences((state) => state.cardsSettings[source])
  const tags = useUserPreferences((state) => state.userSelectedTags)
  const active = useUserPreferences((state) => state.activeUserTag)
  return { ...resolveTags(tags, cardSettings?.language ?? active, fallbackTag), cardSettings }
}
