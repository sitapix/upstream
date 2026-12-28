// Modified by the Upstream project from Hackertab (Apache-2.0).
import { BiCommentDetail } from 'react-icons/bi'
import { VscTriangleUp } from 'react-icons/vsc'
import { Card } from 'src/components/Elements'
import { ListComponent } from 'src/components/List'
import { useUserPreferences } from 'src/stores/preferences'
import type { Article, CardPropsType, Option } from 'src/types'
import { useDashboardFeed } from 'src/features/feed/components/DashboardFeed'
import { hnViews } from '../../api/getHackerNews'
import { useLazyListLoad } from '../../hooks/useLazyListLoad'
import { CardSettings, NEWEST } from '../CardSettings'
import { DiscussionItem } from '../DiscussionItem'
import { RisingFilter, SourceViews } from '../SourceViews'

const sortOptions: Option[] = [
  { label: 'Hacker News order', value: 'ranking' },
  NEWEST,
  { label: 'Points', value: 'points_count', icon: <VscTriangleUp /> },
  { label: 'Comments', value: 'comments_count', icon: <BiCommentDetail /> },
]
const labels = { front: 'Front page', rising: 'Rising', show: 'Show HN', newest: 'Newest' }
const descriptions = {
  front: 'Current Hacker News front page',
  rising: 'Front page stories from the last 24 hours, ranked by points per hour',
  show: 'Projects launched on Show HN',
  newest: 'Latest submissions on Hacker News',
}

const views = hnViews.map((value) => ({
  value,
  label: labels[value],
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
      view={
        <SourceViews
          label="Hacker News stories"
          options={views}
          value={view}
          onSelect={(hnView) => setCardSettings(meta.value, { hnView, sortBy: 'ranking' })}
        />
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
      settingsComponent={
        <CardSettings
          meta={meta}
          sortBy={sortBy}
          sortOptions={view === 'rising' ? undefined : sortOptions}
        />
      }>
      <ListComponent<Article>
        items={data}
        limit={data.length}
        error={error}
        sourceLink={meta.link}
        isLoading={!isVisible || isLoading}
        renderItem={renderItem}
      />
    </Card>
  )
}
