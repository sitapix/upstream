import { usePagedList } from 'src/components/List/usePagedList'
import { Placeholder } from 'src/components/List/Placeholder'
import { useGetFeed } from '../api/getFeed'
import { FeedItem } from './FeedItem'

const FEED_LAYOUT_CLASS = 'grid auto-rows-max grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3'
const FEED_ITEM_CLASS = 'min-w-0 overflow-hidden rounded-xl border border-card-border bg-card-bg'

export default function Feed() {
  const { data: feed, isLoading, error } = useGetFeed()
  const { visible, nextPage } = usePagedList(feed, 21)

  if (error) return <p className="p-6 text-center">{error}</p>
  if (isLoading) {
    return (
      <div className={`${FEED_LAYOUT_CLASS} overflow-hidden`}>
        {Array.from({ length: 12 }, (_, index) => (
          <div className={FEED_ITEM_CLASS} key={`loading-${index}`}>
            <Placeholder />
          </div>
        ))}
      </div>
    )
  }

  if (!visible.length) {
    return (
      <p role="status" className="m-auto p-4 text-text-secondary">
        No unread posts.
      </p>
    )
  }

  return (
    <div className={`${FEED_LAYOUT_CLASS} app-scrollbar min-h-0 overflow-auto`}>
      {visible.map((article) => (
        <FeedItem item={article} key={article.id} className={FEED_ITEM_CLASS} />
      ))}
      {nextPage && <div ref={nextPage} aria-hidden="true" className="col-span-full h-px" />}
    </div>
  )
}
