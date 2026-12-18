import { useMemo, type ReactNode } from 'react'
import { MAX_ITEMS_PER_CARD } from 'src/config'
import { ClickableItem } from 'src/components/Elements/CardLink'
import { Placeholder } from './Placeholder'
import { usePagedList } from './usePagedList'

// Keep the first render just ahead of the viewport. Tall columns can immediately request more.
const PAGE_SIZE = 10

type ListComponentPropsType<T> = {
  items?: T[]
  isLoading: boolean
  renderItem: (item: T, index: number) => ReactNode
  error?: unknown
  sourceLink?: string
  limit?: number
}

export function ListComponent<T extends { id: string }>(props: ListComponentPropsType<T>) {
  const { items, isLoading, error, sourceLink, renderItem, limit = MAX_ITEMS_PER_CARD } = props

  const { visible, nextPage } = usePagedList(isLoading ? undefined : items, PAGE_SIZE, limit)

  // Keep the row keys at the same level so changing rankings moves existing
  // rows instead of remounting their images, actions and expanded descriptions.
  const rows = useMemo(() => visible.map(renderItem), [visible, renderItem])

  if (isLoading) {
    return Array.from({ length: 7 }, (_, i) => <Placeholder key={i} />)
  }
  if (error && !items?.length) {
    return (
      <div className="m-auto p-4 text-center text-sm leading-6 text-text-secondary">
        <p>{error instanceof Error ? error.message : String(error)}</p>
        {sourceLink && (
          <ClickableItem
            className="mt-2 inline-block text-text-primary underline"
            link={sourceLink}>
            Open source website ↗
          </ClickableItem>
        )}
      </div>
    )
  }

  if (items?.length === 0) {
    return (
      <p className="m-auto p-4 text-center text-base leading-6">
        No matches. Try another topic or filter.
      </p>
    )
  }

  if (items?.length && !visible.length) {
    return (
      <p role="status" className="m-auto p-4 text-center text-sm text-text-secondary">
        No unread posts.
      </p>
    )
  }

  return (
    <>
      {rows}
      {nextPage && <div ref={nextPage} aria-hidden="true" className="h-px" />}
    </>
  )
}
