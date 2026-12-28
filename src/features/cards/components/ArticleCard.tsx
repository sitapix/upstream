// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useDashboardFeed } from 'src/features/feed/components/DashboardFeed'
import { useCallback } from 'react'
import { AiOutlineLike } from 'react-icons/ai'
import { BiCommentDetail } from 'react-icons/bi'
import { Card } from 'src/components/Elements'
import { ListComponent } from 'src/components/List'
import { articleSort, articleTopic, globalTopic } from 'src/features/sources/articleSettings'
import { useUserPreferences } from 'src/stores/preferences'
import type { Article, CardPropsType, Option } from 'src/types'
import { useLazyListLoad } from '../hooks/useLazyListLoad'
import { useSelectedTags } from '../hooks/useSelectedTags'
import { ArticleItem } from './ArticleItem'
import { CardLanguagePill } from './CardLanguagePill'
import { CardSettings, NEWEST } from './CardSettings'
import { SourceViews } from './SourceViews'

const defaultOrder = { label: 'Top', value: 'ranking', description: 'Publisher order' }
const sortOptions: Partial<Record<string, Option[]>> = {
  devto: [
    defaultOrder,
    NEWEST,
    { label: 'Reactions', value: 'points_count', icon: <AiOutlineLike /> },
    { label: 'Comments', value: 'comments_count', icon: <BiCommentDetail /> },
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
  const { selectedTag, cardSettings } = useSelectedTags({
    source,
    fallbackTag: globalTag ?? globalTopic,
  })
  const sortBy = articleSort(cardSettings?.sortBy)
  const options = sortOptions[source]
  const setCardSettings = useUserPreferences((s) => s.setCardSettings)
  const { data: items, error, isLoading, retry } = useDashboardFeed().sources.get(source)!
  const renderItem = useCallback(
    (item: Article) => (
      <ArticleItem item={item} key={item.id} rssSource={rss ? source : undefined} />
    ),
    [source, rss]
  )

  return (
    <Card
      {...props}
      ref={ref}
      scrollKey={(globalTag ? selectedTag.value : '') + sortBy}
      titleComponent={
        <>
          <span className="truncate" title={meta.label}>
            {meta.label}
          </span>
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
        retry={retry}
        sourceLink={meta.link}
        isLoading={!isVisible || isLoading}
        renderItem={renderItem}
        limit={meta.category === 'newsletters' ? 72 : undefined}
      />
    </Card>
  )
}
