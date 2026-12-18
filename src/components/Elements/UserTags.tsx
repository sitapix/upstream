import { FiPlus, FiSliders } from 'react-icons/fi'
import { articleTopic } from 'src/features/sources/articleSettings'
import { useUserPreferences } from 'src/stores/preferences'

export const UserTags = ({ children }: { children?: React.ReactNode }) => {
  const { cards, userSelectedTags, activeUserTag, setActiveUserTag } = useUserPreferences()
  const selected = userSelectedTags.some((tag) => tag.value === activeUserTag)
    ? activeUserTag
    : null
  const canFilter =
    userSelectedTags.length > 0 &&
    cards.some(
      ({ name, type }) =>
        type === 'supported' && (name === 'github' || name === 'conferences' || articleTopic(name))
    )
  const topics = canFilter ? [{ label: 'All topics', value: null }, ...userSelectedTags] : []
  return (
    <div
      className={`shrink-0 items-center gap-2 pb-4 pt-1 ${canFilter ? 'flex' : 'hidden md:flex'}`}>
      <div
        className="scroll-options flex min-w-0 items-center gap-1 py-px"
        role="group"
        aria-label="Filter by topic">
        {topics.map((tag) => (
          <button
            key={tag.value || 'all'}
            type="button"
            className="topic-option h-11 shrink-0 rounded-full px-4 text-sm font-medium text-text-secondary transition-colors hover:bg-button-bg hover:text-text-primary focus-visible:-outline-offset-2 md:h-9 pointer-coarse:h-11"
            aria-pressed={selected === tag.value}
            onClick={() => setActiveUserTag(tag.value)}>
            {tag.label}
          </button>
        ))}
        <a
          href="#/settings/topics"
          className="icon-control !inline-flex items-center justify-center gap-1 px-2 !text-sm focus-visible:-outline-offset-2"
          title="Edit topics"
          aria-label="Edit topics">
          <FiPlus />
          {!canFilter && 'Topics'}
        </a>
      </div>
      <a
        href="#/settings/sources"
        className="pressable ml-auto inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-medium text-text-secondary transition-colors hover:bg-button-bg hover:text-text-primary md:h-9 pointer-coarse:h-11">
        <FiSliders /> Sources
      </a>
      {children}
    </div>
  )
}
