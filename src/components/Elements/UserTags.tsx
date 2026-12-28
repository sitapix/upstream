// Modified by the Upstream project from Hackertab (Apache-2.0).
import { MenuDivider, MenuItem, MenuRadioGroup } from '@szhsin/react-menu'
import { FiChevronDown, FiLayers, FiPlus, FiEdit2 } from 'react-icons/fi'
import type { Tag } from 'src/config/topics'
import { articleTopic } from 'src/features/sources/articleSettings'
import { useUserPreferences } from 'src/stores/preferences'
import { useIsMobile } from 'src/providers/useIsMobile'
import { ReadingControls } from 'src/components/List/FeedStatus'
import { MENU_ITEM_CLASS, PopupMenu } from './PopupMenu'

const allTopics = { label: 'All topics', value: '' }

function labelFor(tag: Tag) {
  if (tag.value === 'artificial intelligence') return 'AI'
  if (tag.value === 'webdev') return 'Web dev'
  return tag.label
}

function Topics({ tags }: { tags: Tag[] }) {
  const mobile = useIsMobile()
  const active = useUserPreferences((s) => s.activeUserTag)
  const select = useUserPreferences((s) => s.setActiveUserTag)
  const showRead = useUserPreferences((s) => s.showReadPosts)
  const selected = tags.find((tag) => tag.value === active) ?? allTopics
  const favorites = tags.slice(0, 6)
  if (selected !== allTopics && !favorites.includes(selected)) favorites.splice(-1, 1, selected)

  return (
    <div
      className="topic-picker flex min-w-0 flex-1 items-center gap-0.5"
      role="group"
      aria-label="Filter by topic">
      {[allTopics, ...favorites].map((tag) => (
        <button
          type="button"
          key={tag.value}
          className="topic-option h-9 min-w-0 truncate rounded-full px-3 text-sm font-medium text-text-secondary hover:bg-button-bg hover:text-text-primary pointer-coarse:h-11"
          aria-pressed={tag === selected}
          title={tag.label}
          onClick={() => select(tag.value || null)}>
          {labelFor(tag)}
        </button>
      ))}
      <PopupMenu
        align="start"
        menuButton={
          <button
            type="button"
            className="pressable inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-2 text-sm font-medium text-text-secondary hover:bg-button-bg hover:text-text-primary pointer-coarse:h-11"
            aria-label="More topics">
            <span>More</span>
            <FiChevronDown aria-hidden="true" />
          </button>
        }>
        <MenuRadioGroup
          aria-label="Topics"
          value={selected.value}
          onRadioChange={({ value }) => select(value || null)}>
          {[allTopics, ...tags].map(({ label, value }) => (
            <MenuItem key={value} className={MENU_ITEM_CLASS} type="radio" value={value}>
              {label}
            </MenuItem>
          ))}
        </MenuRadioGroup>
        <MenuDivider />
        {mobile && (
          <MenuItem
            className={MENU_ITEM_CLASS}
            type="checkbox"
            checked={!showRead}
            onClick={() => useUserPreferences.getState().setShowReadPosts(!showRead)}>
            Unread only
          </MenuItem>
        )}
        <MenuItem href="#/settings/topics" className={MENU_ITEM_CLASS}>
          <FiEdit2 /> Edit topics
        </MenuItem>
      </PopupMenu>
    </div>
  )
}

export function UserTags({ children }: { children?: React.ReactNode }) {
  const cards = useUserPreferences((s) => s.cards)
  const tags = useUserPreferences((s) => s.userSelectedTags)
  const canFilter =
    tags.length > 0 &&
    cards.some(
      ({ name, type }) =>
        type === 'supported' && (name === 'github' || name === 'conferences' || articleTopic(name))
    )
  return (
    <div className="dashboard-bar flex shrink-0 items-center justify-between gap-2 pb-3.5 pt-1">
      {canFilter ? (
        <Topics tags={tags} />
      ) : (
        <a
          href="#/settings/topics"
          className="icon-control mr-auto inline-flex! gap-1 px-2 text-sm! max-[385px]:hidden!"
          aria-label="Edit topics">
          <FiPlus /> Topics
        </a>
      )}
      <ReadingControls />
      {children ?? (
        <a
          href="#/settings/sources"
          className="pressable inline-flex md:hidden min-h-9 shrink-0 items-center gap-2 rounded-full px-2 text-sm font-medium text-text-secondary hover:bg-button-bg hover:text-text-primary pointer-coarse:min-h-11">
          <FiLayers /> Sources
        </a>
      )}
    </div>
  )
}
