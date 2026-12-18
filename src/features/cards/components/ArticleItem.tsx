import type { IconType } from 'react-icons'
import { AiOutlineLike, AiTwotoneHeart } from 'react-icons/ai'
import { BiCommentDetail } from 'react-icons/bi'
import { MdAccessTime } from 'react-icons/md'
import {
  CardCompactCounter,
  CardItemWithActions,
  CardLink,
  CardMetaItem,
} from 'src/components/Elements'
import { useUserPreferences } from 'src/stores/preferences'
import type { Article } from 'src/types'
import { relativeTime } from 'src/utils/relativeTime'
import { ProjectDescription } from './ProjectDescription'

const reactions = new Map<string, IconType>([
  ['devto', AiOutlineLike],
  ['hashnode', AiTwotoneHeart],
])

type ArticleItemProps = { item: Article; rssSource?: string }

export function ArticleItem({ item, rssSource }: ArticleItemProps): React.JSX.Element {
  const { source } = item
  const compact = useUserPreferences((state) => state.listingMode === 'compact')
  const Reaction = reactions.get(source)
  const showMetadata = !compact && (!!item.published_at || !!Reaction)
  return (
    <CardItemWithActions
      rssSource={rssSource}
      item={item}
      tags={compact || rssSource ? undefined : item.tags}
      metadata={
        showMetadata && (
          <>
            {!!item.published_at && (
              <CardMetaItem noWrap icon={<MdAccessTime />}>
                {relativeTime(item.published_at)}
              </CardMetaItem>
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
      <CardLink link={item.url}>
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
