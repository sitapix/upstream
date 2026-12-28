// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useQuery } from '@tanstack/react-query'
import { useCallback } from 'react'
import { AiOutlineLike } from 'react-icons/ai'
import { BiCommentDetail } from 'react-icons/bi'
import { VscTriangleUp } from 'react-icons/vsc'
import { Card } from 'src/components/Elements'
import { ListComponent } from 'src/components/List'
import { articleSort, articleTopic, globalTopic } from 'src/features/sources/articleSettings'
import { articlesQuery, rssQuery } from 'src/features/sources/queries'
import { useUserPreferences } from 'src/stores/preferences'
import type { Article, CardPropsType, Option } from 'src/types'
import { useLazyListLoad } from '../hooks/useLazyListLoad'
import { useSelectedTags } from '../hooks/useSelectedTags'
import { ArticleItem } from './ArticleItem'
import { CardLanguagePill } from './CardLanguagePill'
import { CardSettings, NEWEST } from './CardSettings'
import { DiscussionItem } from './DiscussionItem'
import { SourceViews } from './SourceViews'

const defaultOrder = { label: 'Top', value: 'ranking', description: 'Publisher order' }
const reactions = (icon: React.ReactNode) => [
  defaultOrder,
  NEWEST,
  { label: 'Reactions', value: 'points_count', icon },
  { label: 'Comments', value: 'comments_count', icon: <BiCommentDetail /> },
]
const sortOptions: Partial<Record<string, Option[]>> = {
  devto: reactions(<AiOutlineLike />),
  lobsters: [
    defaultOrder,
    NEWEST,
    { label: 'Points', value: 'points_count', icon: <VscTriangleUp /> },
  ],
  medium: [defaultOrder, NEWEST],
  producthunt: [defaultOrder, NEWEST],
}

export function ArticleCard(props: CardPropsType) {
  const { meta } = props
  const { value: source, type } = meta
  const rss = type === 'rss'
  const { ref, isVisible } = useLazyListLoad()
  const globalTag = articleTopic(source)
  const { queryTags, selectedTag, cardSettings } = useSelectedTags({
    source,
    fallbackTag: globalTag ?? globalTopic,
  })
  const sortBy = articleSort(cardSettings?.sortBy)
  const options = sortOptions[source]
  const setCardSettings = useUserPreferences((s) => s.setCardSettings)
  const query = rss
    ? rssQuery(meta.feedUrl || '')
    : articlesQuery(source, { tags: queryTags, sortBy })
  const { data: items, error, isPending, refetch } = useQuery({ ...query, enabled: isVisible })
  const renderItem = useCallback(
    (item: Article) =>
      item.source === 'lobsters' ? (
        <DiscussionItem item={item} key={item.id} />
      ) : (
        <ArticleItem item={item} key={item.id} rssSource={rss ? source : undefined} />
      ),
    [source, rss]
  )

  return (
    <Card
      {...props}
      ref={ref}
      scrollKey={selectedTag.value + sortBy}
      titleComponent={
        <>
          <span className="truncate">{meta.label}</span>
          {globalTag && (
            <CardLanguagePill source={source} fallbackTag={globalTag} selectedTag={selectedTag} />
          )}
        </>
      }
      view={
        options && (
          <SourceViews
            label={meta.label + ' order'}
            options={options}
            value={sortBy}
            onSelect={(sortBy) => setCardSettings(source, { sortBy })}
          />
        )
      }
      settingsComponent={
        <CardSettings meta={meta} globalTag={globalTag} language={selectedTag.value} />
      }>
      <ListComponent
        items={items}
        error={error}
        retry={() => void refetch()}
        sourceLink={meta.link}
        isLoading={isPending}
        renderItem={renderItem}
        limit={meta.category === 'newsletters' ? 72 : undefined}
      />
    </Card>
  )
}
