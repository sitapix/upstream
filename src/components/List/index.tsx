// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useMemo, type ReactNode } from 'react'
import { MAX_ITEMS_PER_CARD } from 'src/config'
import { ClickableItem } from 'src/components/Elements/CardLink'
import { FeedProblem, NoUnread, OfflineEmpty, useOnline } from './FeedStatus'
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
  retry?: () => void
  sites?: string[]
}

export function ListComponent<T extends { id: string }>(props: ListComponentPropsType<T>) {
  const { items, isLoading, error, sourceLink, renderItem, limit = MAX_ITEMS_PER_CARD } = props

  const { visible, nextPage } = usePagedList(isLoading ? undefined : items, PAGE_SIZE, limit)

  // Keep the row keys at the same level so changing rankings moves existing
  // rows instead of remounting their images, actions and expanded descriptions.
  const rows = useMemo(() => visible.map(renderItem), [visible, renderItem])

  const online = useOnline()
  if (!online && !items?.length) return <OfflineEmpty />
  if (isLoading) {
    return Array.from({ length: 7 }, (_, i) => <Placeholder key={i} />)
  }
  if (error && !items?.length) {
    return (
      <div className="m-auto p-4 text-center text-sm leading-6 text-text-secondary">
        <FeedProblem error={error} retry={props.retry} sites={props.sites} />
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
    return <NoUnread />
  }

  return (
    <>
      {online && !!error && (
        <div className="px-4 pt-2 text-sm text-text-secondary">
          Showing saved stories.{' '}
          <FeedProblem error={error} retry={props.retry} sites={props.sites} />
        </div>
      )}
      {rows}
      {nextPage && <div ref={nextPage} aria-hidden="true" className="h-px" />}
    </>
  )
}
