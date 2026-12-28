// Modified by the Upstream project from Hackertab (Apache-2.0).
import { BsRssFill } from 'react-icons/bs'
import { CardItemWithActions, CardLink, PostTime, tagLabel } from 'src/components/Elements'
import { cardsByName } from 'src/config/supportedCards'
import { DevMetric } from 'src/features/cards/components/ArticleItem'
import { DiscussionStats } from 'src/features/cards/components/DiscussionItem'
import { PaceBadge } from 'src/features/cards/components/PaceBadge'
import {
  CalendarMenu,
  ConferenceMeta,
} from 'src/features/cards/components/conferencesCard/ConferenceItem'
import { ArticleTitle, ProjectDescription } from 'src/features/cards/components/ProjectDescription'
import {
  repoDetails,
  RepoName,
  RepoStats,
} from 'src/features/cards/components/githubCard/RepoStats'
import { useCompactMode, useUserPreferences } from 'src/stores/preferences'
import type { FeedItemData } from 'src/types'

export function FeedItem({ item, className }: { item: FeedItemData; className?: string }) {
  const compact = useCompactMode()
  const { source, rssLabel, description, published_at: date } = item
  const card = rssLabel === undefined ? cardsByName.get(source) : undefined
  const byDate = useUserPreferences((s) => s.cardsSettings[source]?.sortBy === 'published_at')
  const dev = source === 'devto' && rssLabel === undefined
  const discussion = source === 'hackernews' && rssLabel === undefined
  const event = 'start_date' in item && 'end_date' in item && rssLabel === undefined ? item : null
  const isRepo = 'stars_count' in item
  const tags = rssLabel === undefined ? item.tags.filter(Boolean).map(tagLabel) : []
  const host = !description && !isRepo && new URL(item.url).hostname.replace(/^www\./, '')
  const byline = (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-[0.825rem] font-medium text-text-secondary">
      <span aria-hidden="true" className="shrink-0 [&>*]:size-4">
        {card?.icon ?? <BsRssFill />}
      </span>
      <span className="truncate">{rssLabel ?? card?.label ?? source}</span>
      {item.topicMatch && <span className="whitespace-nowrap text-xs">· Topic match</span>}
    </span>
  )

  return (
    <div className={className}>
      <CardItemWithActions
        item={item}
        rssSource={rssLabel === undefined ? undefined : source}
        containerClassName="flex h-full flex-col"
        details={isRepo ? repoDetails(item) : tags.join(' · ')}
        metadata={
          event ? (
            <ConferenceMeta item={event} />
          ) : discussion ? (
            <DiscussionStats item={item} />
          ) : isRepo ? (
            <>
              <RepoStats item={item} compact={compact} />
              {compact && byline}
            </>
          ) : (
            <>
              {dev && !byDate && <DevMetric item={item} />}
              {!!date && (!compact || byDate) && <PostTime timestamp={date} />}
              {compact && byline}
              {!compact && (tags[0] || host) && (
                <span className="story-topic truncate">{tags[0] || host}</span>
              )}
            </>
          )
        }>
        {(!compact || discussion || event) && (
          <div className="mb-2 flex items-center justify-between gap-2">
            {byline}
            {event && (
              <div className="event-action -my-1.5">
                <CalendarMenu item={event} />
              </div>
            )}
          </div>
        )}
        <div className="flow-root flex-1">
          {isRepo ? (
            <CardLink readId={item.id} link={item.url} className="block!">
              <RepoName title={item.title} />
            </CardLink>
          ) : (
            <ArticleTitle item={item} />
          )}
          {!compact && description && <ProjectDescription text={description} />}
        </div>
        {item.pace && <PaceBadge pace={item.pace} unit={isRepo ? 'stars' : 'pts'} />}
      </CardItemWithActions>
    </div>
  )
}
