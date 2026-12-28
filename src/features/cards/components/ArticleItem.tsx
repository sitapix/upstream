import type { IconType } from 'react-icons'
import { AiOutlineLike, AiTwotoneHeart } from 'react-icons/ai'
import { BiCommentDetail } from 'react-icons/bi'
import {
  CardCompactCounter,
  CardItemWithActions,
  CardLink,
  CardMetaItem,
  PostTime,
  tagLabel,
} from 'src/components/Elements'
import { useCompactMode } from 'src/stores/preferences'
import type { Article } from 'src/types'
import { ProjectDescription } from './ProjectDescription'

const reactions = new Map<string, IconType>([
  ['devto', AiOutlineLike],
  ['hashnode', AiTwotoneHeart],
])

type ArticleItemProps = { item: Article; rssSource?: string }

export function ArticleItem({ item, rssSource }: ArticleItemProps): React.JSX.Element {
  const { source } = item
  const compact = useCompactMode()
  const Reaction = reactions.get(source)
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
                  <span className="sr-only"> comments</span>
                </CardMetaItem>
                <CardMetaItem noWrap icon={<Reaction />}>
                  {item.points_count}
                  <span className="sr-only"> reactions</span>
                </CardMetaItem>
              </>
            )}
          </>
        )
      }>
      <CardLink readId={item.id} link={item.url}>
        {compact && Reaction && (
          <CardCompactCounter icon={<Reaction />} value={item.points_count} />
        )}
        <span>{item.title}</span>
      </CardLink>
      {!compact && source === 'producthunt' && item.description && (
        <ProjectDescription text={item.description} />
      )}
    </CardItemWithActions>
  )
}
