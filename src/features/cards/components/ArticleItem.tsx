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
import { useCompactMode } from 'src/stores/preferences'
import type { Article } from 'src/types'
import { ArticleTitle, ProjectDescription } from './ProjectDescription'

type ArticleItemProps = { item: Article; rssSource?: string }

export function ArticleItem({ item, rssSource }: ArticleItemProps): React.JSX.Element {
  const { source } = item
  const compact = useCompactMode()
  const Reaction = source === 'devto' ? AiOutlineLike : undefined
  const tags = rssSource ? [] : item.tags.filter(Boolean).map(tagLabel)
  const showMetadata = !compact && (!!item.published_at || !!Reaction || tags.length > 0)
  return (
    <CardItemWithActions
      rssSource={rssSource}
      item={item}
      details={tags.length > 0 && tags.join(' · ')}
      metadata={
        showMetadata && (
          <>
            {!!item.published_at && <PostTime timestamp={item.published_at} />}
            {!!tags.length && (
              <span className="story-topic truncate" title={tags.join(' · ')}>
                {tags[0]}
              </span>
            )}
            {Reaction && (
              <>
                <CardMetaItem noWrap icon={<BiCommentDetail />}>
                  {item.comments_count}
                  <span className="sr-only">
                    {item.comments_count === 1 ? ' comment' : ' comments'}
                  </span>
                </CardMetaItem>
                <CardMetaItem noWrap icon={<Reaction />}>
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
        {compact && Reaction && (
          <CardCompactCounter icon={<Reaction />} value={item.points_count} />
        )}
      </ArticleTitle>
      {!compact && (source === 'producthunt' || source === 'console') && item.description && (
        <ProjectDescription text={item.description} />
      )}
    </CardItemWithActions>
  )
}
