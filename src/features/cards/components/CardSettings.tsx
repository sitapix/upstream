// Modified by the Upstream project from Hackertab (Apache-2.0).
import {
  MenuDivider,
  type MenuInstance,
  MenuItem,
  MenuRadioGroup,
  SubMenu,
} from '@szhsin/react-menu'
import { memo, useContext, useRef } from 'react'
import { AiOutlineCode } from 'react-icons/ai'
import { BsBoxArrowInUpRight } from 'react-icons/bs'
import { FiArrowLeft, FiArrowRight, FiMoreHorizontal } from 'react-icons/fi'
import { IoTrashBinOutline } from 'react-icons/io5'
import { LiaSortSolid } from 'react-icons/lia'
import { MdDateRange, MdOutlineDragIndicator } from 'react-icons/md'
import { FilterMenuItems } from 'src/components/Elements/FilterMenuItems'
import { MENU_CLASS, MENU_ITEM_CLASS, PopupMenu } from 'src/components/Elements/PopupMenu'
import { availableCards } from 'src/config/supportedCards'
import type { Tag } from 'src/config/topics'
import { ColumnMoveContext } from 'src/providers/ColumnMoveContext'
import { moveSource, useUserPreferences } from 'src/stores/preferences'
import type { CardPropsType, Option } from 'src/types'
import { getSafeHttpUrl } from 'src/utils/UrlUtils'
import { myStack } from '../hooks/useSelectedTags'

type CardSettingsProps = {
  meta: CardPropsType['meta']
  sortBy?: string
  globalTag?: Tag
  language?: string
  sortOptions?: Option[]
  children?: React.ReactNode
}

export const NEWEST = { label: 'Newest', value: 'published_at', icon: <MdDateRange /> }

// Both menus mount their children on demand. Only sort topics when a menu opens.
export const LanguageOptions = memo(function LanguageOptions({
  id,
  globalTag,
  language,
  divider,
}: {
  id: string
  globalTag: Tag
  language?: string
  divider?: boolean
}) {
  const tags = useUserPreferences((state) => state.userSelectedTags)
  const option = (tag: Tag) => (
    <MenuItem
      data-filter-result
      key={tag.value}
      className={MENU_ITEM_CLASS}
      type="radio"
      value={tag.value}>
      {tag.label}
    </MenuItem>
  )
  return (
    <MenuRadioGroup
      aria-label="Language"
      value={language}
      onRadioChange={({ value }) =>
        useUserPreferences.getState().setCardSettings(id, { language: value })
      }>
      <FilterMenuItems
        items={tags.toSorted((a, b) => a.label.localeCompare(b.label))}
        label="Find a topic">
        {(visible) => visible.map(option)}
      </FilterMenuItems>
      {divider && <MenuDivider className="!bg-card-border" />}
      {option(globalTag)}
      {option(myStack)}
    </MenuRadioGroup>
  )
})

function MoveOptions({
  id,
  onMove,
  closeMenu,
}: {
  id: string
  onMove: () => void
  closeMenu: () => void
}) {
  const columnMove = useContext(ColumnMoveContext)
  const cards = useUserPreferences((s) => s.cards)
  const custom = useUserPreferences((s) => s.userCustomCards)
  const sources = availableCards(cards, custom, 'cards')
  const index = sources.findIndex((s) => s.value === id)
  if (index < 0 || sources.length < 2) return null

  function move(direction: number) {
    const target = sources[index + direction]
    if (!target) return
    moveSource(id, target.value)
    requestAnimationFrame(onMove)
  }

  return (
    <>
      {columnMove && (
        <MenuItem
          className={
            MENU_ITEM_CLASS + ' touch-none select-none cursor-grab! active:cursor-grabbing!'
          }
          aria-describedby={columnMove.instructions}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return
            event.preventDefault()
            columnMove.start(index, onMove, { pointer: event.nativeEvent, closeMenu })
          }}
          onClick={(event) => {
            if (!event.key && event.syntheticEvent.detail) {
              event.keepOpen = true
              return
            }
            // Don't let the same key that picks up the column drop it again.
            event.syntheticEvent.preventDefault()
            event.syntheticEvent.stopPropagation()
            columnMove.start(index, onMove)
          }}>
          <MdOutlineDragIndicator aria-hidden="true" /> Drag to move
        </MenuItem>
      )}
      <MenuItem className={MENU_ITEM_CLASS} disabled={index === 0} onClick={() => move(-1)}>
        <FiArrowLeft /> Move left
      </MenuItem>
      <MenuItem
        className={MENU_ITEM_CLASS}
        disabled={index === sources.length - 1}
        onClick={() => move(1)}>
        <FiArrowRight /> Move right
      </MenuItem>
      <MenuDivider />
    </>
  )
}

export const CardSettings = memo(function CardSettings({
  meta: { value: id, label, link: url },
  sortBy,
  globalTag,
  language,
  sortOptions,
  children,
}: CardSettingsProps): React.JSX.Element {
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<MenuInstance>(null)
  const openLinksNewTab = useUserPreferences((state) => state.openLinksNewTab)
  const removeCard = useUserPreferences((state) => state.removeCard)
  const setCardSettings = useUserPreferences((state) => state.setCardSettings)
  const hasTopics = useUserPreferences((state) => state.userSelectedTags.length > 0)
  const showLanguage = globalTag && hasTopics
  const link = getSafeHttpUrl(url)

  return (
    <PopupMenu
      instanceRef={menu}
      menuButton={
        <button
          type="button"
          ref={trigger}
          className="icon-control shrink-0 md:!min-w-8"
          aria-label={`Settings for ${label}`}
          title="Source settings">
          <FiMoreHorizontal aria-hidden="true" size={19} />
        </button>
      }>
      {children}
      {showLanguage && (
        <SubMenu
          itemProps={{ className: MENU_ITEM_CLASS }}
          menuClassName={MENU_CLASS}
          overflow="auto"
          label={
            <span className="flex w-full items-center gap-2">
              <AiOutlineCode /> Language
            </span>
          }>
          <LanguageOptions id={id} globalTag={globalTag} language={language} divider />
        </SubMenu>
      )}
      {sortOptions && (
        <SubMenu
          itemProps={{ className: MENU_ITEM_CLASS }}
          menuClassName={MENU_CLASS}
          label={
            <span className="flex w-full items-center gap-2">
              <LiaSortSolid /> Sort by
            </span>
          }>
          <MenuRadioGroup
            aria-label="Sort by"
            value={sortBy}
            onRadioChange={({ value }) => setCardSettings(id, { sortBy: value })}>
            {sortOptions.map((option) => (
              <MenuItem
                className={MENU_ITEM_CLASS}
                key={option.value}
                type="radio"
                value={option.value}>
                {option.icon} {option.label}
              </MenuItem>
            ))}
          </MenuRadioGroup>
        </SubMenu>
      )}
      {(sortOptions || showLanguage) && <MenuDivider className="!bg-card-border" />}
      <MoveOptions
        id={id}
        closeMenu={() => menu.current?.closeMenu()}
        onMove={() => {
          trigger.current
            ?.closest('[data-card-wrapper]')
            ?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
          trigger.current?.focus({ preventScroll: true })
        }}
      />
      {link && (
        <MenuItem
          className={MENU_ITEM_CLASS}
          onClick={() =>
            window.open(link, openLinksNewTab ? '_blank' : '_self', 'noopener,noreferrer')
          }>
          <BsBoxArrowInUpRight /> {openLinksNewTab ? 'Open in new tab' : 'Open source'}
        </MenuItem>
      )}
      <MenuItem className={MENU_ITEM_CLASS} onClick={() => removeCard(id, label)}>
        <IoTrashBinOutline /> Remove source
      </MenuItem>
    </PopupMenu>
  )
})
