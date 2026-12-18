import { BsRssFill } from 'react-icons/bs'
import { MdAccessTime } from 'react-icons/md'
import { relativeTime } from 'src/utils/relativeTime'
import { CardItemWithActions, CardLink, CardMetaItem } from 'src/components/Elements'
import { cardsByName } from 'src/config/supportedCards'
import { PaceBadge } from 'src/features/cards/components/PaceBadge'
import { ProjectDescription } from 'src/features/cards/components/ProjectDescription'
import { RepoStats } from 'src/features/cards/components/githubCard/RepoStats'
import { useUserPreferences } from 'src/stores/preferences'
import type { FeedItemData } from 'src/types'

export function FeedItem({ item, className }: { item: FeedItemData; className?: string }) {
  const compact = useUserPreferences((state) => state.listingMode === 'compact')
  const { source, rssLabel, description, image_url: image, published_at: date } = item
  const card = rssLabel === undefined ? cardsByName.get(source) : undefined
  const isRepo = 'stars_count' in item
  const host =
    !compact &&
    !description &&
    !image &&
    !isRepo &&
    new URL(item.url).hostname.replace(/^www\./, '')

  return (
    <div className={className}>
      <CardItemWithActions
        item={item}
        rssSource={rssLabel === undefined ? undefined : source}
        containerClassName="h-full"
        metadata={
          <>
            <CardMetaItem className="inline-flex min-w-0 items-center gap-1">
              <span aria-hidden="true" className="shrink-0 [&>*]:size-3">
                {card?.icon ?? <BsRssFill />}
              </span>
              <span className="truncate">{rssLabel ?? card?.label ?? source}</span>
            </CardMetaItem>
            {!compact && isRepo && <RepoStats item={item} />}
            {!compact && !isRepo && !!date && (
              <CardMetaItem noWrap title={new Date(date).toUTCString()} icon={<MdAccessTime />}>
                {relativeTime(date)}
              </CardMetaItem>
            )}
          </>
        }>
        <CardLink link={item.url} className="items-start justify-between gap-3">
          <span className="min-w-0">
            {item.title}
            {host && (
              <span className="mt-1 block text-xs font-normal text-text-secondary">{host}</span>
            )}
          </span>
          {image && !compact && (
            <img
              key={image}
              src={image}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              className="size-16 shrink-0 rounded-lg object-cover"
              onError={(event) => {
                event.currentTarget.hidden = true
              }}
            />
          )}
        </CardLink>
        {item.pace && <PaceBadge pace={item.pace} unit={isRepo ? 'stars' : 'pts'} />}
        {!compact && description && <ProjectDescription text={description} />}
      </CardItemWithActions>
    </div>
  )
}
