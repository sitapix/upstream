// Modified by the Upstream project from Hackertab (Apache-2.0).
import { MenuDivider, type MenuInstance, MenuItem } from '@szhsin/react-menu'
import { memo, useContext, useRef, useState } from 'react'
import { AiOutlineCode } from 'react-icons/ai'
import { BsBoxArrowInUpRight } from 'react-icons/bs'
import { FiArrowLeft, FiArrowRight, FiMoreHorizontal } from 'react-icons/fi'
import { IoTrashBinOutline } from 'react-icons/io5'
import { MdOutlineDragIndicator } from 'react-icons/md'
import { MENU_ITEM_CLASS, PopupMenu } from 'src/components/Elements/PopupMenu'
import { availableCards } from 'src/config/supportedCards'
import type { Tag } from 'src/config/topics'
import { ColumnMoveContext } from 'src/providers/ColumnMoveContext'
import { moveSource, useUserPreferences } from 'src/stores/preferences'
import type { CardPropsType } from 'src/types'
import { getSafeHttpUrl } from 'src/utils/UrlUtils'
import { SourceTopic } from './SourceTopic'

type CardSettingsProps = {
  meta: CardPropsType['meta']
  globalTag?: Tag
  language?: string
  children?: React.ReactNode
}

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
  globalTag,
  language,
  children,
}: CardSettingsProps): React.JSX.Element {
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<MenuInstance>(null)
  const openLinksNewTab = useUserPreferences((state) => state.openLinksNewTab)
  const removeCard = useUserPreferences((state) => state.removeCard)
  const [topicOpen, setTopicOpen] = useState(false)
  const hasTopics = useUserPreferences((state) => state.userSelectedTags.length > 0)
  const showLanguage = globalTag && hasTopics
  const link = getSafeHttpUrl(url)

  return (
    <>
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
          <>
            <MenuItem
              className={MENU_ITEM_CLASS}
              aria-haspopup="dialog"
              onClick={() => setTopicOpen(true)}>
              <AiOutlineCode /> Topic
            </MenuItem>
            <MenuDivider className="!bg-card-border" />
          </>
        )}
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
      {topicOpen && globalTag && (
        <SourceTopic
          name={id}
          label={id === 'github' ? 'GitHub' : label}
          globalTag={globalTag}
          language={language}
          onClose={(back) => {
            setTopicOpen(false)
            trigger.current?.focus({ preventScroll: true })
            if (back) requestAnimationFrame(() => menu.current?.openMenu('first'))
          }}
        />
      )}
    </>
  )
})
