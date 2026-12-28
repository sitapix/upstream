// Modified by the Upstream project from Hackertab (Apache-2.0).
import { memo } from 'react'
import { BiCommentDetail } from 'react-icons/bi'
import { VscTriangleUp } from 'react-icons/vsc'
import {
  CardItemWithActions,
  CardLink,
  CardMetaItem,
  ClickableItem,
  PostTime,
} from 'src/components/Elements'
import { useCompactMode, useUserPreferences } from 'src/stores/preferences'
import type { Article } from 'src/types'
import { PaceBadge } from './PaceBadge'

export function DiscussionStats({ item }: { item: Article }) {
  const compact = useCompactMode()
  const sort = useUserPreferences(({ cardsSettings: { hackernews } }) =>
    hackernews?.hnView === 'rising' ? undefined : hackernews?.sortBy
  )
  const byDate = sort === 'published_at'
  const domain = new URL(item.url).hostname.replace(/^www\./, '')
  const comments = (
    <ClickableItem
      readId={item.id}
      link={item.canonical_url || item.url}
      title="Open Hacker News discussion"
      className="-m-1 inline-flex items-center gap-1 p-1 whitespace-nowrap tabular-nums text-text-secondary no-underline [@media(pointer:coarse)]:-my-3 [@media(pointer:coarse)]:py-3">
      <BiCommentDetail aria-hidden="true" />
      {item.comments_count}
      <span className="sr-only">
        {item.comments_count === 1 ? ' comment on ' : ' comments on '}
        {item.title}
      </span>
    </ClickableItem>
  )
  return (
    <>
      {sort === 'comments_count' && comments}
      <CardMetaItem
        noWrap
        className="!text-[#a84310] [html[data-theme=dark]_&]:!text-[#efab85]"
        icon={<VscTriangleUp />}>
        {item.points_count} {item.points_count === 1 ? 'point' : 'points'}
      </CardMetaItem>
      {sort !== 'comments_count' && comments}
      {(!compact || byDate) && !!item.published_at && <PostTime timestamp={item.published_at} />}
      {!compact && domain !== 'news.ycombinator.com' && (
        <span className="story-domain truncate" title={domain}>
          {domain}
        </span>
      )}
    </>
  )
}

export const DiscussionItem = memo(function DiscussionItem({ item }: { item: Article }) {
  return (
    <CardItemWithActions item={item} metadata={<DiscussionStats item={item} />}>
      <CardLink readId={item.id} link={item.url}>
        {item.title}
      </CardLink>
      {item.pace && <PaceBadge pace={item.pace} unit="pts" />}
    </CardItemWithActions>
  )
})
