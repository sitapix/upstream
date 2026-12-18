import { useLayoutEffect, useState } from 'react'
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import { useUserPreferences } from 'src/stores/preferences'

const firstCard = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(':scope > [data-card-wrapper]')

function scrollCard(container: HTMLElement, direction: -1 | 1) {
  const card = firstCard(container)
  if (!card) return
  const gap = Number.parseFloat(getComputedStyle(container).columnGap) || 0
  container.scrollBy({
    left: direction * (card.offsetWidth + gap),
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
}

export const ScrollCardsNavigator = ({ container }: { container: HTMLDivElement | null }) => {
  const cards = useUserPreferences((state) => state.cards)
  const [leftButtonVisible, setLeftButtonVisible] = useState(false)
  const [rightButtonVisible, setRightButtonVisible] = useState(false)

  useLayoutEffect(() => {
    if (!container) return
    const updateVisibility = () => {
      const left = Math.abs(container.scrollLeft)
      setLeftButtonVisible(left > 1)
      setRightButtonVisible(container.scrollWidth - container.clientWidth - left > 1)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return
      if (
        e.target instanceof Element &&
        e.target.closest(
          'input,textarea,select,button,[contenteditable],[role="menu"],[role="dialog"]'
        )
      )
        return
      scrollCard(container, e.key === 'ArrowLeft' ? -1 : 1)
    }

    updateVisibility()
    const observer = new ResizeObserver(updateVisibility)
    observer.observe(container)
    // Changing the column limit can resize cards without resizing the track.
    const card = firstCard(container)
    if (card) observer.observe(card)
    container.addEventListener('scroll', updateVisibility)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      observer.disconnect()
      container.removeEventListener('scroll', updateVisibility)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [container, cards])

  if (!container || (!leftButtonVisible && !rightButtonVisible)) return null
  return (
    <div className="column-controls flex shrink-0">
      <button
        type="button"
        aria-label="Previous cards"
        title="Previous cards"
        disabled={!leftButtonVisible}
        className="icon-control disabled:opacity-30"
        onClick={() => scrollCard(container, -1)}>
        <FiChevronLeft />
      </button>
      <button
        type="button"
        aria-label="Next cards"
        title="Next cards"
        disabled={!rightButtonVisible}
        className="icon-control disabled:opacity-30"
        onClick={() => scrollCard(container, 1)}>
        <FiChevronRight />
      </button>
    </div>
  )
}
