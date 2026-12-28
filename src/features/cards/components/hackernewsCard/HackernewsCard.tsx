// Modified by the Upstream project from Hackertab (Apache-2.0).
import { BiCommentDetail } from 'react-icons/bi'
import { VscTriangleUp } from 'react-icons/vsc'
import { Card } from 'src/components/Elements'
import { ListComponent } from 'src/components/List'
import { useUserPreferences } from 'src/stores/preferences'
import type { Article, CardPropsType, Option } from 'src/types'
import { useDashboardFeed } from 'src/features/feed/components/DashboardFeed'
import { hnLabels } from 'src/features/feed/api/filters'
import { hnViews } from '../../api/getHackerNews'
import { useLazyListLoad } from '../../hooks/useLazyListLoad'
import { CardSettings } from '../CardSettings'
import { DiscussionItem } from '../DiscussionItem'
import { NEWEST, RisingFilter, SourceMenu } from '../SourceViews'

const sortOptions: (Option & { short?: string })[] = [
  { label: 'Hacker News order', short: 'Sort', value: 'ranking' },
  { ...NEWEST, label: 'Newest in this list', short: 'Newest' },
  { label: 'Points', value: 'points_count', icon: <VscTriangleUp /> },
  { label: 'Comments', value: 'comments_count', icon: <BiCommentDetail /> },
]
const descriptions = {
  front: 'Current Hacker News front page',
  rising: 'Front page stories from the last 24 hours, ranked by points per hour',
  show: 'Projects launched on Show HN',
  newest: 'Latest submissions on Hacker News',
}

const views = hnViews.map((value) => ({
  value,
  label: hnLabels[value],
  short: value === 'newest' ? 'Latest' : undefined,
  description: descriptions[value],
}))

const renderItem = (item: Article) => <DiscussionItem item={item} key={item.id} />

export default function HackernewsCard(props: CardPropsType) {
  const { meta } = props
  const { ref, isVisible } = useLazyListLoad()
  const setCardSettings = useUserPreferences((state) => state.setCardSettings)
  const { hackernews, sources } = useDashboardFeed()
  const { isLoading, error, view, sortBy, projectsOnly } = hackernews
  const data = sources.get('hackernews')!.data as Article[]

  return (
    <Card
      ref={ref}
      {...props}
      scrollKey={view + sortBy + projectsOnly}
      titleComponent={
        <>
          <span className="hn-name">Hacker News</span>
          <abbr className="hn-short" title="Hacker News">
            HN
          </abbr>
        </>
      }
      view={
        <>
          <SourceMenu
            kind="view"
            source="Hacker News"
            options={views}
            value={view}
            onSelect={(hnView) => setCardSettings(meta.value, { hnView })}
          />
          {view !== 'rising' && (
            <SourceMenu
              kind="sort"
              source="Hacker News"
              options={sortOptions}
              value={sortBy}
              onSelect={(sortBy) => setCardSettings(meta.value, { sortBy })}
            />
          )}
        </>
      }
      toolbar={
        <div className="px-4">
          {view === 'rising' && (
            <RisingFilter
              unit="Points"
              label="Projects only"
              checked={projectsOnly}
              onChange={(projectsOnly) => setCardSettings(meta.value, { projectsOnly })}
            />
          )}
        </div>
      }
      settingsComponent={<CardSettings meta={meta} />}>
      <ListComponent<Article>
        items={data}
        limit={data.length}
        error={error}
        source={meta.value}
        sourceLink={meta.link}
        isLoading={!isVisible || isLoading}
        renderItem={renderItem}
      />
    </Card>
  )
}
