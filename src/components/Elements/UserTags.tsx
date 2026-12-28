// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useRef } from 'react'
import { MenuDivider, MenuItem, MenuRadioGroup } from '@szhsin/react-menu'
import { FiChevronDown, FiLayers, FiPlus, FiEdit2 } from 'react-icons/fi'
import type { Tag } from 'src/config/topics'
import { articleTopic } from 'src/features/sources/articleSettings'
import { conferenceFilters } from 'src/features/sources/queries'
import { githubFilters } from 'src/features/sources/github'
import { sourceLanguage } from 'src/features/cards/hooks/useSelectedTags'
import { ActiveFilters } from 'src/features/feed/components/ActiveFilters'
import { NewStories, useDashboardFeed } from 'src/features/feed/components/DashboardFeed'
import { useUserPreferences } from 'src/stores/preferences'
import { useIsMobile } from 'src/providers/useIsMobile'
import { ReadingControls } from 'src/components/List/FeedStatus'
import { FilterMenuItems } from './FilterMenuItems'
import { MENU_ITEM_CLASS, PopupMenu } from './PopupMenu'

const allTopics = { label: 'All topics', value: '' }

function labelFor(tag: Tag) {
  if (tag.value === 'artificial intelligence') return 'AI'
  if (tag.value === 'webdev') return 'Web dev'
  return tag.label
}

function mobileLabel(tag: Tag) {
  if (tag === allTopics) return 'Topics'
  if (tag.value === 'javascript') return 'JS'
  if (tag.value === 'typescript') return 'TS'
  return labelFor(tag)
}

function Topics({ tags }: { tags: Tag[] }) {
  const mobile = useIsMobile()
  const trigger = useRef<HTMLButtonElement>(null)
  const active = useUserPreferences((s) => s.activeUserTag)
  const select = useUserPreferences((s) => s.setActiveUserTag)
  const selected = tags.find((tag) => tag.value === active) ?? allTopics
  const favorites = tags.slice(0, 6)
  if (selected !== allTopics && !favorites.includes(selected)) favorites.splice(-1, 1, selected)

  return (
    <div
      className="topic-picker flex min-w-0 flex-1 items-center gap-0.5"
      role="group"
      aria-label="Filter by topic">
      {!mobile &&
        [allTopics, ...favorites].map((tag) => (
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
            ref={trigger}
            className="more-topics pressable inline-flex h-9 min-w-0 items-center gap-1 rounded-full px-2 text-sm font-medium text-text-secondary hover:bg-button-bg hover:text-text-primary pointer-coarse:h-11"
            aria-label={mobile ? labelFor(selected) + ', choose topic' : 'More topics'}>
            {mobile ? <span className="truncate">{mobileLabel(selected)}</span> : <span>More</span>}
            <FiChevronDown className="shrink-0" aria-hidden="true" />
          </button>
        }>
        <FilterMenuItems items={[allTopics, ...tags]} label="Find a topic">
          {(visible) => (
            <MenuRadioGroup
              aria-label="Topics"
              value={selected.value}
              onRadioChange={({ value }) => {
                select(value || null)
                // Enter in the filter activates a result through a programmatic click.
                requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
              }}>
              {visible.map(({ label, value }) => (
                <MenuItem
                  key={value}
                  data-filter-result
                  className={MENU_ITEM_CLASS}
                  type="radio"
                  value={value}>
                  {label}
                </MenuItem>
              ))}
            </MenuRadioGroup>
          )}
        </FilterMenuItems>
        <MenuDivider />
        <MenuItem href="#/settings/topics" className={MENU_ITEM_CLASS}>
          <FiEdit2 /> Edit topics
        </MenuItem>
      </PopupMenu>
    </div>
  )
}

function TopicScope() {
  const { selected } = useDashboardFeed()
  const { activeUserTag: active, cardsSettings, userSelectedTags } = useUserPreferences()
  const topic = userSelectedTags.find((tag) => tag.value === active)
  if (!topic) return null
  const filtered: string[] = []
  const ranked: string[] = []
  for (const { value, type, label } of selected) {
    if (type === 'rss' || sourceLanguage(cardsSettings[value], active) !== active) continue
    if (value === 'github') {
      if (githubFilters([topic.value]).tag) filtered.push('GitHub')
      else ranked.push('GitHub')
    } else if (value === 'freecodecamp') ranked.push(label)
    else if (
      articleTopic(value) ||
      (value === 'conferences' && conferenceFilters([topic.value]).length)
    )
      filtered.push(label)
  }
  const count = filtered.length + ranked.length
  const summary = [
    filtered.length && 'Filtered on ' + filtered.join(', '),
    ranked.length && 'Matches first on ' + ranked.join(', '),
    count < selected.length && (count ? 'Other sources unchanged' : 'No sources affected'),
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <div className="topic-scope text-xs text-text-secondary">
      <span className="hidden md:inline">{summary}</span>
      <details className="md:hidden">
        <summary className="cursor-pointer">
          {topic.label} applies to {count} of {selected.length} sources
        </summary>
        <p className="mt-1">{summary}</p>
      </details>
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
    <>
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
        <NewStories />
        <ReadingControls />
        {children ?? (
          <a
            href="#/settings/sources"
            className="pressable inline-flex md:hidden min-h-9 shrink-0 items-center gap-2 rounded-full px-2 text-sm font-medium text-text-secondary hover:bg-button-bg hover:text-text-primary pointer-coarse:min-h-11">
            <FiLayers /> Sources
          </a>
        )}
      </div>
      <ActiveFilters>{canFilter && <TopicScope />}</ActiveFilters>
    </>
  )
}
