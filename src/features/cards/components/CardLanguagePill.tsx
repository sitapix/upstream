// Modified by the Upstream project from Hackertab (Apache-2.0).
import { FiChevronDown } from 'react-icons/fi'
import { PopupMenu } from 'src/components/Elements/PopupMenu'
import type { Tag } from 'src/config/topics'
import { useUserPreferences } from 'src/stores/preferences'
import { LanguageOptions } from './CardSettings'

type CardLanguagePillProps = { source: string; fallbackTag: Tag; selectedTag: Tag }

// Only an override needs a second indicator beside the source name.
export function CardLanguagePill({ source, fallbackTag, selectedTag }: CardLanguagePillProps) {
  const hasTopics = useUserPreferences((state) => state.userSelectedTags.length > 0)
  const active = useUserPreferences((state) => state.activeUserTag)
  if (!hasTopics || selectedTag.value === (active ?? fallbackTag.value)) return null
  return (
    <PopupMenu
      align="start"
      menuButton={
        <button
          type="button"
          aria-label={'Change ' + source + ' language, ' + selectedTag.label}
          className="language-pill pressable inline-flex min-h-8 min-w-0 max-w-full items-center gap-1 rounded-full bg-chip-bg px-1.5 text-xs font-normal tracking-normal text-text-secondary hover:bg-card-focus pointer-coarse:min-h-11">
          <span className="truncate" title={selectedTag.label}>
            {selectedTag.label}
          </span>
          <FiChevronDown aria-hidden="true" className="shrink-0" />
        </button>
      }>
      <LanguageOptions id={source} globalTag={fallbackTag} language={selectedTag.value} />
    </PopupMenu>
  )
}
