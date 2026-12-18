import { Card } from 'src/components/Elements'
import { ListComponent } from 'src/components/List'
import { useGetFeed } from 'src/features/feed/api/getFeed'
import { FeedItem } from 'src/features/feed/components/FeedItem'
import type { CardPropsType, FeedItemData } from 'src/types'
import { useLazyListLoad } from '../hooks/useLazyListLoad'
import { CardSettings } from './CardSettings'

const renderItem = (item: FeedItemData) => <FeedItem item={item} key={item.id} />

export default function CombinedFeedCard(props: CardPropsType) {
  const { meta } = props
  const { ref, isVisible } = useLazyListLoad()
  const { data: articles, isLoading, error } = useGetFeed(isVisible)

  return (
    <Card ref={ref} settingsComponent={<CardSettings meta={meta} />} {...props}>
      <ListComponent<FeedItemData>
        items={articles}
        error={error}
        isLoading={isLoading}
        renderItem={renderItem}
      />
    </Card>
  )
}
