import { FiChevronDown } from 'react-icons/fi'
import { ControlledMenu, useHover, useMenuState } from '@szhsin/react-menu'
import { useRef } from 'react'
import type { Tag } from 'src/config/topics'
import { useUserPreferences } from 'src/stores/preferences'
import { CARD_MENU_CLASS, LanguageOptions } from './CardSettings'

type CardLanguagePillProps = { source: string; fallbackTag: Tag; selectedTag: Tag }

export function CardLanguagePill({ source, fallbackTag, selectedTag }: CardLanguagePillProps) {
  const hasTopics = useUserPreferences((state) => state.userSelectedTags.length > 0)
  const label = 'Change ' + source + ' language'
  const anchorRef = useRef<HTMLButtonElement>(null!)
  const [menuProps, toggleMenu] = useMenuState({ transition: true })
  const { anchorProps, hoverProps } = useHover(menuProps.state, toggleMenu)
  if (!hasTopics) return null
  return (
    <>
      <button
        {...anchorProps}
        ref={anchorRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={menuProps.state === 'open' || menuProps.state === 'opening'}
        className="inline-flex min-w-0 max-w-28 items-center gap-1 rounded-full bg-chip-bg px-1.5 py-1 text-xs font-normal tracking-normal text-text-secondary transition-colors hover:bg-card-focus focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            toggleMenu(true)
          }
        }}>
        <span className="truncate" title={selectedTag.label}>
          {selectedTag.label}
        </span>
        <FiChevronDown aria-hidden="true" className="shrink-0" />
      </button>
      <ControlledMenu
        {...menuProps}
        {...hoverProps}
        anchorRef={anchorRef}
        aria-label={label}
        menuClassName={CARD_MENU_CLASS}
        portal
        direction="bottom"
        align="start"
        onClose={(event) => {
          toggleMenu(false)
          if (event.key) anchorRef.current?.focus()
        }}>
        <LanguageOptions id={source} globalTag={fallbackTag} language={selectedTag.value} />
      </ControlledMenu>
    </>
  )
}
