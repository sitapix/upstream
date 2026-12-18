import { memo } from 'react'
import { BiCommentDetail } from 'react-icons/bi'
import { MdAccessTime } from 'react-icons/md'
import { VscTriangleUp } from 'react-icons/vsc'
import {
  CardItemWithActions,
  CardCompactCounter,
  CardLink,
  CardMetaItem,
  ClickableItem,
} from 'src/components/Elements'
import { useUserPreferences } from 'src/stores/preferences'
import type { Article } from 'src/types'
import { relativeTime } from 'src/utils/relativeTime'
import { PaceBadge } from './PaceBadge'

export const DiscussionItem = memo(function DiscussionItem({ item }: { item: Article }) {
  const compact = useUserPreferences((state) => state.listingMode === 'compact')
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
              link={item.canonical_url || item.url}
              className="mr-2.5 whitespace-nowrap text-xs text-text-secondary no-underline">
              <BiCommentDetail className="mr-1 inline-block align-[-0.125em]" />{' '}
              {item.comments_count}
              <span className="sr-only"> comments</span>
            </ClickableItem>
            {!!item.published_at && (
              <CardMetaItem
                noWrap
                title={new Date(item.published_at).toUTCString()}
                icon={<MdAccessTime />}>
                {relativeTime(item.published_at)}
              </CardMetaItem>
            )}
          </>
        )
      }>
      <CardLink link={item.url}>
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
