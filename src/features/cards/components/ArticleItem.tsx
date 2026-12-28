// Modified by the Upstream project from Hackertab (Apache-2.0).
import { AiOutlineLike } from 'react-icons/ai'
import { BiCommentDetail } from 'react-icons/bi'
import {
  CardCompactCounter,
  CardItemWithActions,
  CardMetaItem,
  PostTime,
  tagLabel,
} from 'src/components/Elements'
import { useCompactMode, useUserPreferences } from 'src/stores/preferences'
import type { Article } from 'src/types'
import { ArticleTitle, ProjectDescription } from './ProjectDescription'

export function DevMetric({ item, compact = false }: { item: Article; compact?: boolean }) {
  const sort = useUserPreferences((s) => s.cardsSettings.devto?.sortBy)
  const comments = sort === 'comments_count'
  const icon = comments ? <BiCommentDetail /> : <AiOutlineLike />
  const count = comments ? item.comments_count : item.points_count
  const value = (
    <>
      {count}
      <span className="sr-only">{comments ? ' comments' : ' reactions'}</span>
    </>
  )
  return compact ? (
    <CardCompactCounter icon={icon} value={value} />
  ) : (
    <CardMetaItem noWrap icon={icon}>
      {value}
    </CardMetaItem>
  )
}

type ArticleItemProps = { item: Article; rssSource?: string }

export function ArticleItem({ item, rssSource }: ArticleItemProps): React.JSX.Element {
  const { source } = item
  const compact = useCompactMode()
  const dev = source === 'devto'
  const byDate = useUserPreferences((s) => s.cardsSettings[source]?.sortBy === 'published_at')
  const tags = rssSource ? [] : item.tags.filter(Boolean).map(tagLabel)
  const showMetadata = (!compact || byDate) && (!!item.published_at || dev || tags.length > 0)
  return (
    <CardItemWithActions
      rssSource={rssSource}
      item={item}
      details={tags.length > 0 && tags.join(' · ')}
      metadata={
        showMetadata && (
          <>
            {!!item.published_at && <PostTime timestamp={item.published_at} />}
            {!compact && !!tags.length && (
              <span className="story-topic truncate" title={tags.join(' · ')}>
                {tags[0]}
              </span>
            )}
            {!compact && dev && (
              <>
                <CardMetaItem noWrap icon={<BiCommentDetail />}>
                  {item.comments_count}
                  <span className="sr-only">
                    {item.comments_count === 1 ? ' comment' : ' comments'}
                  </span>
                </CardMetaItem>
                <CardMetaItem noWrap icon={<AiOutlineLike />}>
                  {item.points_count}
                  <span className="sr-only">
                    {item.points_count === 1 ? ' reaction' : ' reactions'}
                  </span>
                </CardMetaItem>
              </>
            )}
          </>
        )
      }>
      <ArticleTitle item={item}>
        {compact && !byDate && dev && <DevMetric item={item} compact />}
      </ArticleTitle>
      {!compact && (source === 'producthunt' || source === 'console') && item.description && (
        <ProjectDescription text={item.description} />
      )}
    </CardItemWithActions>
  )
}
