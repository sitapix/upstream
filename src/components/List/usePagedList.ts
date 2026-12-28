// Modified by the Upstream project from Hackertab (Apache-2.0).
import { pageToRestore, ReadingKey } from './readingPosition'
import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useUserPreferences } from 'src/stores/preferences'
import { isStoryRead, useReadPosts } from 'src/stores/readPosts'

export function useHiddenPostIds(): ReadonlySet<string> | null {
  const showRead = useUserPreferences((state) => state.showReadPosts)
  return useReadPosts((state) => (showRead ? null : state.readPostIdSet))
}

// Both the grid and each dashboard column scroll inside their own container.
export function usePagedList<T extends { id: string }>(
  items: T[] | undefined,
  pageSize: number,
  limit = Infinity,
  view?: string
) {
  const cardKey = useContext(ReadingKey)
  const [requested, setCount] = useState(pageSize)
  const nextPage = useRef<HTMLDivElement>(null)
  const read = useHiddenPostIds()
  const filtered = useMemo(() => {
    if (!items) return []
    return read ? items.filter((item) => !isStoryRead(read, item)) : items
  }, [items, read])
  const count = Math.max(requested, pageToRestore(view ?? cardKey, filtered, pageSize))
  const hasMore = count < Math.min(filtered.length, limit)
  const visible = useMemo(() => filtered.slice(0, Math.min(count, limit)), [filtered, count, limit])

  useEffect(() => {
    const marker = nextPage.current
    if (!hasMore || !marker) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        setCount(count + pageSize)
      },
      { root: marker.parentElement, rootMargin: '0px 0px 240px' }
    )
    observer.observe(marker)
    return () => observer.disconnect()
  }, [count, hasMore, pageSize, view, cardKey])

  return { visible, nextPage: hasMore ? nextPage : null }
}
