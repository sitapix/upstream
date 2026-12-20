import { BiCommentDetail } from 'react-icons/bi'
import { VscTriangleUp } from 'react-icons/vsc'
import { Card } from 'src/components/Elements'
import { ListComponent } from 'src/components/List'
import { useUserPreferences } from 'src/stores/preferences'
import type { Article, CardPropsType, Option } from 'src/types'
import { hnViews, useGetHackerNews } from '../../api/getHackerNews'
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
  rising: 'Fastest point gains among submissions from the last 24 hours',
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
  const { data, isLoading, error, view, sortBy, projectsOnly, partial } =
    useGetHackerNews(isVisible)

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
          {partial && (
            <p role="status" className="mt-2 text-center text-xs text-text-secondary">
              Some Hacker News lists couldn’t refresh.
            </p>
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
        isLoading={isLoading}
        renderItem={renderItem}
      />
    </Card>
  )
}
