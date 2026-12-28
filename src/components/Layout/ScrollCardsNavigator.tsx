// Modified by the Upstream project from Hackertab (Apache-2.0).
import { MenuDivider, MenuItem } from '@szhsin/react-menu'
import { useLayoutEffect, useState } from 'react'
import { FiChevronDown, FiChevronLeft, FiChevronRight, FiLayers, FiSliders } from 'react-icons/fi'
import type { SupportedCardType } from 'src/types'
import { FilterMenuItems } from '../Elements/FilterMenuItems'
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
}

export function ScrollCardsNavigator({ container, sources }: Props) {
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
      if (container.querySelector('[data-moving]')) return
      const columns = Array.from(
        container.querySelectorAll<HTMLElement>(':scope > [data-card-wrapper]')
      )
      const target = e.target instanceof Element ? e.target : null
      const current = columns.findIndex((column) => column.contains(target))
      if (current < 0 && target !== document.body && target !== container) return
      const { step, gap } = cardStep(container)
      if (!step) return
      e.preventDefault()
      const direction = e.key === 'ArrowLeft' ? -1 : 1
      const first = Math.round(container.scrollLeft / step)
      const visible = Math.max(1, Math.round((container.clientWidth + gap) / step))
      const next = (current < 0 ? first : current) + direction
      const destination = columns[next]
      if (!destination) return
      // Move the track and focus together, even for rapidly repeated keys.
      const start = Math.max(next - visible + 1, Math.min(next, first + direction))
      container.scrollTo({ left: columns[start].offsetLeft, behavior: 'instant' })
      destination.focus({ preventScroll: true })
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
  return (
    <div className="column-controls flex shrink-0 items-center gap-1">
      <PopupMenu
        menuButton={
          <button
            type="button"
            className="pressable source-picker flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-medium hover:bg-button-bg pointer-coarse:min-h-11"
            title="Jump to a source or manage sources">
            <FiLayers className="max-sm:hidden" aria-hidden="true" />
            <span className={paged ? 'sr-only' : 'max-sm:sr-only'}>Jump to source</span>
            {!paged && (
              <span aria-hidden="true" className="sm:hidden">
                Sources
              </span>
            )}
            {paged && (
              <span className="font-normal text-text-secondary tabular-nums">
                {rangeLabel}
                <span className="hidden sm:inline"> of </span>
                <span className="sm:hidden">/</span>
                {total}
              </span>
            )}
            <FiChevronDown aria-hidden="true" />
          </button>
        }>
        <FilterMenuItems label="Find a source" items={sources}>
          {(visible) =>
            visible.map((source) => {
              const index = sources.indexOf(source)
              return (
                <MenuItem
                  data-filter-result
                  key={source.value}
                  className={MENU_ITEM_CLASS}
                  onClick={() => {
                    const card = container?.querySelectorAll<HTMLElement>(
                      ':scope > [data-card-wrapper]'
                    )[index]
                    // Let the menu restore its trigger before focusing the destination.
                    requestAnimationFrame(() => {
                      card?.scrollIntoView({
                        block: 'nearest',
                        inline: 'nearest',
                        behavior: 'instant',
                      })
                      card?.focus({ preventScroll: true })
                    })
                  }}>
                  <span className="truncate">{source.label}</span>
                  {index >= start && index < end && (
                    <span className="ml-auto text-xs text-text-secondary">Visible</span>
                  )}
                </MenuItem>
              )
            })
          }
        </FilterMenuItems>
        <MenuDivider />
        <MenuItem className={MENU_ITEM_CLASS} href="#/settings/sources">
          <FiSliders /> Manage sources
        </MenuItem>
      </PopupMenu>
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
