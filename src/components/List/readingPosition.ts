import { createContext, useLayoutEffect, useRef } from 'react'
import { useUserPreferences } from 'src/stores/preferences'

// Deliberately tab-local. A new tab should start at the top of the dashboard.
type Position = { id: string; offset: number; top: number; count: number }
const positions = new Map<string, Position>()
export const ReadingKey = createContext('')

export function pageToRestore(key: string, items: { id: string }[], pageSize: number) {
  const saved = positions.get(key)
  if (!saved) return pageSize
  const index = items.findIndex((item) => item.id === saved.id)
  return Math.max(saved.count, index + pageSize)
}

export function useReadingPosition(view: string) {
  const showRead = useUserPreferences((s) => s.showReadPosts)
  const key = JSON.stringify([view, showRead])
  const ref = useRef<HTMLDivElement>(null)

  // Run after each list commit. A feed can hydrate in several batches and the
  // same headline can move when a reader chooses to reveal new stories.
  useLayoutEffect(() => {
    const list = ref.current
    if (!list) return
    const rows = list.getElementsByClassName('post-row') as HTMLCollectionOf<HTMLElement>
    if (!rows.length) return
    const saved = positions.get(key)
    if (saved) {
      const anchor = Array.from(rows).find((row) => row.dataset.storyId === saved.id)
      if (anchor) {
        const offset = anchor.getBoundingClientRect().top - list.getBoundingClientRect().top
        list.scrollTop += offset - saved.offset
      } else list.scrollTop = saved.top
    }

    function remember() {
      if (!list || !list.isConnected) return
      if (list.scrollTop <= 0) {
        positions.delete(key)
        return
      }
      const top = list.getBoundingClientRect().top
      let anchor: HTMLElement | undefined
      for (const row of rows) {
        if (row.getBoundingClientRect().bottom > top) {
          anchor = row
          break
        }
      }
      if (!anchor?.dataset.storyId) return
      positions.delete(key)
      positions.set(key, {
        id: anchor.dataset.storyId,
        offset: anchor.getBoundingClientRect().top - top,
        top: list.scrollTop,
        count: rows.length,
      })
      if (positions.size > 64) positions.delete(positions.keys().next().value!)
    }
    list.addEventListener('scroll', remember, { passive: true })
    return () => list.removeEventListener('scroll', remember)
  })
  return { key, ref }
}
