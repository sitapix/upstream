import { BsRssFill } from 'react-icons/bs'
import { CardItemWithActions, CardLink, CardMetaItem, PostTime } from 'src/components/Elements'
import { cardsByName } from 'src/config/supportedCards'
import { PaceBadge } from 'src/features/cards/components/PaceBadge'
import { ProjectDescription, ProjectImage } from 'src/features/cards/components/ProjectDescription'
import { RepoStats } from 'src/features/cards/components/githubCard/RepoStats'
import { useCompactMode } from 'src/stores/preferences'
import type { FeedItemData } from 'src/types'

export function FeedItem({ item, className }: { item: FeedItemData; className?: string }) {
  const compact = useCompactMode()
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
        containerClassName="flex h-full flex-col"
        metadata={
          <>
            <CardMetaItem className="inline-flex min-w-0 items-center gap-1">
              <span aria-hidden="true" className="shrink-0 [&>*]:size-3">
                {card?.icon ?? <BsRssFill />}
              </span>
              <span className="truncate">{rssLabel ?? card?.label ?? source}</span>
            </CardMetaItem>
            {!compact && isRepo && <RepoStats item={item} />}
            {!compact && !isRepo && !!date && <PostTime timestamp={date} />}
          </>
        }>
        <div className="flow-root flex-1">
          <CardLink link={item.url} className="block!">
            {image && !compact && <ProjectImage src={image} />}
            {item.title}
            {host && (
              <span className="mt-1 block text-xs font-normal tracking-normal text-text-secondary">
                {host}
              </span>
            )}
          </CardLink>
          {!compact && description && <ProjectDescription text={description} />}
        </div>
        {item.pace && <PaceBadge pace={item.pace} unit={isRepo ? 'stars' : 'pts'} />}
      </CardItemWithActions>
    </div>
  )
}
