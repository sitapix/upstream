// Modified by the Upstream project from Hackertab (Apache-2.0).
import { memo } from 'react'
import { BiCommentDetail } from 'react-icons/bi'
import { VscTriangleUp } from 'react-icons/vsc'
import {
  CardItemWithActions,
  CardCompactCounter,
  CardLink,
  CardMetaItem,
  ClickableItem,
  PostTime,
} from 'src/components/Elements'
import { useCompactMode } from 'src/stores/preferences'
import type { Article } from 'src/types'
import { PaceBadge } from './PaceBadge'

export const DiscussionItem = memo(function DiscussionItem({ item }: { item: Article }) {
  const compact = useCompactMode()
  const domain = new URL(item.url).hostname.replace(/^www\./, '')
  const pointsColor =
    item.source === 'lobsters'
      ? '!text-[#a91916] [html[data-theme=dark]_&]:!text-[#ff8580]'
      : '!text-[#bd4205] [html[data-theme=dark]_&]:!text-[#ff935d]'

  return (
    <CardItemWithActions
      item={item}
      metadata={
        !compact && (
          <>
            <CardMetaItem noWrap className={pointsColor} icon={<VscTriangleUp />}>
              {item.points_count} points
            </CardMetaItem>
            <ClickableItem
              readId={item.id}
              link={item.canonical_url || item.url}
              className="-m-1 inline-flex items-center gap-1 p-1 whitespace-nowrap tabular-nums text-text-secondary no-underline [@media(pointer:coarse)]:-my-3 [@media(pointer:coarse)]:py-3">
              <BiCommentDetail aria-hidden="true" />
              {item.comments_count}
              <span className="sr-only"> comments</span>
            </ClickableItem>
            {!!item.published_at && <PostTime timestamp={item.published_at} />}
            {domain !== 'news.ycombinator.com' && domain !== 'lobste.rs' && (
              <span className="story-domain truncate" title={domain}>
                {domain}
              </span>
            )}
          </>
        )
      }>
      <CardLink readId={item.id} link={item.url}>
        {compact && (
          <CardCompactCounter
            className={pointsColor}
            icon={<VscTriangleUp />}
            value={item.points_count}
          />
        )}
        <span>{item.title}</span>
      </CardLink>
      {item.pace && <PaceBadge pace={item.pace} unit="pts" />}
    </CardItemWithActions>
  )
})
