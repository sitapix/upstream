// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useDashboardFeed } from 'src/features/feed/components/DashboardFeed'
import { Card } from 'src/components/Elements'
import { ListComponent } from 'src/components/List'
import type { CardPropsType, Conference } from 'src/types'
import { useLazyListLoad } from '../../hooks/useLazyListLoad'
import { useSelectedTags } from '../../hooks/useSelectedTags'
import { CardLanguagePill } from '../CardLanguagePill'
import { CardSettings } from '../CardSettings'
import ConferenceItem from './ConferenceItem'

const GLOBAL_TAG = { label: 'Global', value: 'general' }
const renderItem = (item: Conference) => <ConferenceItem item={item} key={item.id} />

export default function ConferencesCard(props: CardPropsType) {
  const { meta } = props
  const { ref, isVisible } = useLazyListLoad()
  const { selectedTag } = useSelectedTags({
    source: meta.value,
    fallbackTag: GLOBAL_TAG,
  })
  const { data, error, isLoading, retry } = useDashboardFeed().sources.get(meta.value)!

  return (
    <Card
      ref={ref}
      scrollKey={selectedTag.value}
      {...props}
      titleComponent={
        <>
          <span className="truncate">{meta.label}</span>
          <CardLanguagePill
            source={meta.value}
            fallbackTag={GLOBAL_TAG}
            selectedTag={selectedTag}
          />
        </>
      }
      settingsComponent={
        <CardSettings meta={meta} globalTag={GLOBAL_TAG} language={selectedTag.value} />
      }>
      <ListComponent
        items={data as Conference[] | undefined}
        error={error}
        retry={retry}
        sourceLink={meta.link}
        isLoading={!isVisible || isLoading}
        renderItem={renderItem}
      />
    </Card>
  )
}
