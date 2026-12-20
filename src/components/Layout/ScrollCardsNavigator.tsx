import { MenuDivider, MenuItem } from '@szhsin/react-menu'
import { useLayoutEffect, useState } from 'react'
import { FiChevronDown, FiChevronLeft, FiChevronRight, FiLayers, FiSliders } from 'react-icons/fi'
import type { SupportedCardType } from 'src/types'
import { MENU_ITEM_CLASS, PopupMenu } from '../Elements/PopupMenu'

function cardStep(container: HTMLElement) {
  const card = container.querySelector<HTMLElement>(':scope > [data-card-wrapper]')
  const gap = Number.parseFloat(getComputedStyle(container).columnGap) || 0
  return { card, gap, step: (card?.offsetWidth ?? 0) + gap }
}

function behavior() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
}

function scrollCard(container: HTMLElement, direction: -1 | 1) {
  container.scrollBy({ left: direction * cardStep(container).step, behavior: behavior() })
}

type Props = {
  container: HTMLDivElement | null
  sources: SupportedCardType[]
  dashboard: boolean
}

export function ScrollCardsNavigator({ container, sources, dashboard }: Props) {
  const [range, setRange] = useState({ start: 0, end: 0 })
  const total = sources.length

  useLayoutEffect(() => {
    if (!container) return
    const update = () => {
      const { step, gap } = cardStep(container)
      if (!step) return
      const visible = Math.max(1, Math.round((container.clientWidth + gap) / step))
      const start = Math.max(0, Math.min(total - visible, Math.round(container.scrollLeft / step)))
      const end = Math.min(total, start + visible)
      setRange((prev) => (prev.start === start && prev.end === end ? prev : { start, end }))
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return
      if (
        e.target instanceof Element &&
        e.target.closest(
          'input,textarea,select,button,[contenteditable],[role="menu"],[role="dialog"],dialog'
        )
      )
        return
      scrollCard(container, e.key === 'ArrowLeft' ? -1 : 1)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(container)
    const { card } = cardStep(container)
    if (card) observer.observe(card)
    container.addEventListener('scroll', update)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      observer.disconnect()
      container.removeEventListener('scroll', update)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [container, sources, total])

  const { start, end } = range
  const paged = end > 0 && end - start < total
  const rangeLabel = start + 1 === end ? String(end) : start + 1 + '–' + end
  if (!dashboard && !paged) return null
  return (
    <div className="column-controls flex shrink-0 items-center gap-1">
      {dashboard && (
        <PopupMenu
          menuButton={
            <button
              type="button"
              className="pressable source-picker flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-medium hover:bg-button-bg pointer-coarse:min-h-11"
              aria-label={paged ? 'Sources, ' + rangeLabel + ' of ' + total : 'Sources'}
              title="Jump to a source or manage sources">
              <FiLayers className="max-sm:hidden" aria-hidden="true" />
              <span>Sources</span>
              {paged && (
                <span className="font-normal text-text-secondary tabular-nums">
                  {rangeLabel} of {total}
                </span>
              )}
              <FiChevronDown aria-hidden="true" />
            </button>
          }>
          {sources.map(({ value, label }, index) => (
            <MenuItem
              key={value}
              className={MENU_ITEM_CLASS}
              onClick={() => {
                const card = container?.querySelectorAll<HTMLElement>(
                  ':scope > [data-card-wrapper]'
                )[index]
                card?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: behavior() })
                card?.focus({ preventScroll: true })
              }}>
              <span className="truncate">{label}</span>
              {index >= start && index < end && (
                <span className="ml-auto text-xs text-text-secondary">Visible</span>
              )}
            </MenuItem>
          ))}
          <MenuDivider />
          <MenuItem className={MENU_ITEM_CLASS} href="#/settings/sources">
            <FiSliders /> Manage sources
          </MenuItem>
        </PopupMenu>
      )}
      {container && paged && (
        <>
          <button
            type="button"
            aria-label="Previous source"
            title="Previous source"
            disabled={start === 0}
            className="icon-control disabled:opacity-30"
            onClick={() => scrollCard(container, -1)}>
            <FiChevronLeft />
          </button>
          <button
            type="button"
            aria-label="Next source"
            title="Next source"
            disabled={end === total}
            className="icon-control disabled:opacity-30"
            onClick={() => scrollCard(container, 1)}>
            <FiChevronRight />
          </button>
        </>
      )}
    </div>
  )
}
