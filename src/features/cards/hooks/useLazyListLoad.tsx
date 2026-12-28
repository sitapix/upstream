// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useLayoutEffect, useRef, useState } from 'react'

export function useLazyListLoad() {
  const ref = useRef<HTMLDivElement | null>(null)
  const [isVisible, setIsVisible] = useState(false)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return

    const bounds = element.getBoundingClientRect()
    // A column can overlap the page gutter while completely clipped by the track.
    const track = element.closest('[data-cards-container]')?.getBoundingClientRect()
    const isInitiallyVisible =
      bounds.bottom > Math.max(0, track?.top ?? 0) &&
      bounds.right > Math.max(0, track?.left ?? 0) &&
      bounds.top < Math.min(window.innerHeight, track?.bottom ?? Infinity) &&
      bounds.left < Math.min(window.innerWidth, track?.right ?? Infinity)

    // IntersectionObserver callbacks run asynchronously. Start loading cards
    // already in the viewport during layout so their request is not delayed.
    if (isInitiallyVisible) {
      setIsVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.unobserve(entry.target)
        }
      },
      { threshold: 0.1 }
    )

    observer.observe(element)

    return () => observer.disconnect()
  }, [])

  return { ref, isVisible }
}
