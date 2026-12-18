import { useQuery } from '@tanstack/react-query'
import { Card } from 'src/components/Elements'
import { ListComponent } from 'src/components/List'
import { conferencesQuery } from 'src/features/sources/queries'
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
  const { queryTags, selectedTag } = useSelectedTags({
    source: meta.value,
    fallbackTag: GLOBAL_TAG,
  })
  const { data, error, isPending } = useQuery({
    ...conferencesQuery(queryTags),
    enabled: isVisible,
  })

  return (
    <Card
      ref={ref}
      {...props}
      titleComponent={
        <>
          {meta.label}
          {selectedTag.value !== GLOBAL_TAG.value && (
            <CardLanguagePill
              source={meta.value}
              fallbackTag={GLOBAL_TAG}
              selectedTag={selectedTag}
            />
          )}
        </>
      }
      settingsComponent={
        <CardSettings
          url={meta.link}
          id={meta.value}
          globalTag={GLOBAL_TAG}
          language={selectedTag.value}
        />
      }>
      <ListComponent
        items={data}
        error={error}
        sourceLink={meta.link}
        isLoading={isPending}
        renderItem={renderItem}
      />
    </Card>
  )
}
