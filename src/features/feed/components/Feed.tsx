// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useUserPreferences } from 'src/stores/preferences'
import { useReadingPosition } from 'src/components/List/readingPosition'
import { usePagedList } from 'src/components/List/usePagedList'
import {
  FeedNotice,
  FeedRetry,
  NoUnread,
  OfflineEmpty,
  useOnline,
} from 'src/components/List/FeedStatus'
import { Placeholder } from 'src/components/List/Placeholder'
import { EmptyStories } from './ActiveFilters'
import { useDashboardFeed } from './DashboardFeed'
import { FeedItem } from './FeedItem'

const FEED_LAYOUT_CLASS =
  'grid auto-rows-max grid-cols-[repeat(auto-fill,minmax(min(100%,21rem),1fr))] gap-(--cards-gap)'
const FEED_ITEM_CLASS = 'min-w-0 overflow-hidden rounded-2xl border border-card-border bg-card-bg'

export default function Feed() {
  const { data: feed, isLoading, error, failed, sites } = useDashboardFeed()
  const online = useOnline()
  const topic = useUserPreferences((s) => s.activeUserTag)
  const position = useReadingPosition('feed:' + (topic ?? ''))
  const { visible, nextPage } = usePagedList(feed, 21, Infinity, position.key)

  if (!online && !feed.length) return <OfflineEmpty />
  if (error)
    return (
      <div role="status" className="m-auto p-6 text-center">
        <p>
          {sites.length
            ? 'Allow access to read ' + sites.map((site) => new URL(site).hostname).join(', ') + '.'
            : error}
        </p>
        {failed.length > 0 && <FeedRetry sites={sites} />}
        <a href="#/settings/sources" className="block py-2 font-medium text-accent hover:underline">
          Manage sources
        </a>
      </div>
    )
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

  return (
    <>
      <FeedNotice failed={failed} sites={sites} />
      {!feed.length ? (
        <EmptyStories />
      ) : !visible.length ? (
        <NoUnread />
      ) : (
        <div
          key={position.key}
          ref={position.ref}
          className={`${FEED_LAYOUT_CLASS} app-scrollbar min-h-0 overflow-auto`}>
          {visible.map((article) => (
            <FeedItem item={article} key={article.id} className={FEED_ITEM_CLASS} />
          ))}
          {nextPage && <div ref={nextPage} aria-hidden="true" className="col-span-full h-px" />}
        </div>
      )}
    </>
  )
}
