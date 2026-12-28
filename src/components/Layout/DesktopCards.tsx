// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useEffect, useId, useRef } from 'react'
import { ArticleCard } from 'src/features/cards/components/ArticleCard'
import { type ColumnDrag, ColumnMoveContext } from 'src/providers/ColumnMoveContext'
import { moveSource } from 'src/stores/preferences'
import type { SupportedCardType } from 'src/types'

type DesktopCardsProps = {
  sources: SupportedCardType[]
  container: HTMLDivElement | null
}

export default function DesktopCards({ sources, container }: DesktopCardsProps): React.JSX.Element {
  const instructions = useId()
  const announcement = useRef<HTMLSpanElement>(null)
  const cancel = useRef<(() => void) | null>(null)
  useEffect(() => () => cancel.current?.(), [container, sources])

  // Update the live region without rendering every feed during a move.
  function announce(message: string) {
    if (announcement.current) announcement.current.textContent = message
  }

  function start(from: number, restoreFocus: () => void, drag?: ColumnDrag) {
    if (!container || cancel.current) return
    const pointer = drag?.pointer
    const track = container
    const columns = Array.from(track.querySelectorAll<HTMLElement>(':scope > [data-card-wrapper]'))
    const column = columns[from]
    const card = sources[from]
    const bounds = track.getBoundingClientRect()
    const { width, height } = column.getBoundingClientRect()
    const step = width + parseFloat(getComputedStyle(track).columnGap)
    const initialScroll = track.scrollLeft
    const maxScroll = track.scrollWidth - track.clientWidth
    const controller = new AbortController()
    const { signal } = controller
    let frame = 0
    let to = from
    let active = false

    function preview(index: number) {
      if (active && to === index) return
      if (!active) {
        active = true
        column.dataset.moving = ''
        drag?.closeMenu?.()
      }
      to = index
      // All columns share a width. Shift the intervening cards without remounting their feeds.
      const offset = from < to ? -step : step
      columns.forEach((item, i) => {
        if (i === from) return
        const displaced = (from < i && i <= to) || (to <= i && i < from)
        item.style.translate = displaced ? `${offset}px` : ''
      })
      announce(`Moving ${card.label}, position ${to + 1} of ${columns.length}.`)
    }

    function finish(commit: boolean) {
      controller.abort()
      cancelAnimationFrame(frame)
      cancel.current = null
      if (pointer && column.hasPointerCapture(pointer.pointerId)) {
        column.releasePointerCapture(pointer.pointerId)
      }
      if (!active) {
        if (commit) drag?.onTap?.()
        return
      }
      const scroll = commit ? track.scrollLeft : initialScroll
      delete column.dataset.moving
      column.style.transition = ''
      for (const item of columns) item.style.translate = ''
      if (commit && to !== from) moveSource(card.value, sources[to].value)
      announce(commit ? `${card.label} dropped at position ${to + 1}.` : 'Move cancelled.')
      // Firefox can re-snap to the moved column when its position changes.
      requestAnimationFrame(() => {
        if (!column.isConnected || cancel.current) return
        if (!pointer) return restoreFocus()
        track.scrollLeft = scroll
        if (commit)
          column.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
      })
    }

    function keyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.preventDefault()
        stop()
        return
      }
      if (pointer) return
      if ([' ', 'Enter', 'Tab'].includes(event.key)) {
        event.preventDefault()
        if (!event.repeat) finish(true)
        return
      }
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      const next = to + (event.key === 'ArrowLeft' ? -1 : 1)
      if (!columns[next]) return
      preview(next)
      column.style.translate = `${(next - from) * step}px`
      const left = columns[next].offsetLeft
      track.scrollLeft = Math.max(
        left + width - track.clientWidth,
        Math.min(track.scrollLeft, left)
      )
    }

    const stop = () => finish(false)
    cancel.current = stop
    window.addEventListener('blur', stop, { signal })
    window.addEventListener('resize', stop, { signal })
    window.addEventListener('keydown', keyDown, { signal })

    if (!pointer) {
      preview(from)
      return
    }

    const edge = bounds.width * 0.15
    const { pointerId, clientX, clientY } = pointer
    let overTrack = true

    function pointerMove(event: PointerEvent) {
      if (event.pointerId !== pointerId) return
      const dx = event.clientX - clientX
      const dy = event.clientY - clientY
      if (!active && Math.hypot(dx, dy) <= 5) return
      const left = Math.max(0, edge - (event.clientX - bounds.left))
      const right = Math.max(0, edge - (bounds.right - event.clientX))
      const speed = ((right - left) / edge) * 18
      column.style.transition = 'none'
      function move() {
        const x = dx + track.scrollLeft - initialScroll
        column.style.translate = `${x}px ${dy}px`
        const position = from * step + x
        overTrack =
          Math.abs(dy) < height && position > -width && position < bounds.width + maxScroll
        const target = Math.min(columns.length - 1, Math.max(0, Math.round(position / step)))
        preview(overTrack ? target : from)
        const before = track.scrollLeft
        if (speed) track.scrollLeft = Math.min(maxScroll, before + speed)
        if (before !== track.scrollLeft) frame = requestAnimationFrame(move)
      }
      cancelAnimationFrame(frame)
      move()
    }

    // The menu is portaled and closes as soon as the column starts moving.
    column.setPointerCapture(pointerId)
    column.addEventListener('lostpointercapture', stop, { signal })
    column.addEventListener('pointercancel', stop, { signal })
    column.addEventListener('pointermove', pointerMove, { signal })
    column.addEventListener(
      'pointerup',
      (event) => {
        if (event.pointerId === pointerId) finish(overTrack)
      },
      { signal }
    )
  }

  return (
    <ColumnMoveContext value={{ instructions, start, sources }}>
      <span id={instructions} className="sr-only">
        Press Space or Enter to pick up a source. Move with the left and right arrows. Press Space
        or Enter to drop it, or Escape to cancel.
      </span>
      <span ref={announcement} className="sr-only" aria-live="assertive" />
      {sources.map((card) => {
        const Component = card.component || ArticleCard
        return (
          <div
            key={card.value}
            data-card-wrapper={card.value}
            tabIndex={-1}
            aria-label={card.label}
            role="region">
            <Component meta={card} />
          </div>
        )
      })}
    </ColumnMoveContext>
  )
}
