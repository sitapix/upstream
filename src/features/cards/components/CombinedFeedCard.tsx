// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useUserPreferences } from 'src/stores/preferences'
import { Card } from 'src/components/Elements'
import { FeedNotice } from 'src/components/List/FeedStatus'
import { ListComponent } from 'src/components/List'
import { useDashboardFeed } from 'src/features/feed/components/DashboardFeed'
import { FeedItem } from 'src/features/feed/components/FeedItem'
import type { CardPropsType, FeedItemData } from 'src/types'
import { useLazyListLoad } from '../hooks/useLazyListLoad'
import { CardSettings } from './CardSettings'

const renderItem = (item: FeedItemData) => <FeedItem item={item} key={item.id} />

export default function CombinedFeedCard(props: CardPropsType) {
  const { meta } = props
  const topic = useUserPreferences((s) => s.activeUserTag)
  const { ref, isVisible } = useLazyListLoad()
  const { data: articles, isLoading, error, failed, sites } = useDashboardFeed()

  return (
    <Card
      toolbar={!!articles.length && <FeedNotice failed={failed} sites={sites} />}
      ref={ref}
      scrollKey={topic ?? ''}
      settingsComponent={<CardSettings meta={meta} />}
      {...props}>
      <ListComponent<FeedItemData>
        items={articles}
        error={error}
        sites={sites}
        isLoading={!isVisible || isLoading}
        renderItem={renderItem}
      />
    </Card>
  )
}
