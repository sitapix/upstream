import { useQuery } from '@tanstack/react-query'
import { FiCheck, FiPlus, FiUser } from 'react-icons/fi'
import {
  Card,
  CardItemWithActions,
  CardLink,
  CardMetaItem,
  ClickableItem,
  PostTime,
  showToast,
} from 'src/components/Elements'
import { ListComponent } from 'src/components/List'
import { CardSettings } from 'src/features/cards/components/CardSettings'
import { ProjectDescription, ProjectImage } from 'src/features/cards/components/ProjectDescription'
import { useLazyListLoad } from 'src/features/cards/hooks/useLazyListLoad'
import { selectedSites } from 'src/features/sources/access'
import { requestSites } from 'src/features/sources/permissions'
import { articlesQuery } from 'src/features/sources/queries'
import { useCompactMode, useUserPreferences } from 'src/stores/preferences'
import type { Article, CardPropsType } from 'src/types'

function buildMetadata(item: Article): React.JSX.Element | null {
  if (!item.creator) return item.published_at ? <PostTime timestamp={item.published_at} /> : null
  return (
    <CardMetaItem icon={<FiUser />} className="truncate" title={item.creator}>
      {item.creator}
    </CardMetaItem>
  )
}

function BuildItem({ item }: { item: Article }): React.JSX.Element {
  const compact = useCompactMode()
  return (
    <CardItemWithActions item={item} metadata={!compact && buildMetadata(item)}>
      <CardLink readId={item.id} link={item.url} className="block!">
        {!compact && item.image_url && <ProjectImage src={item.image_url} />}
        {item.title}
      </CardLink>
      {!compact && item.description && <ProjectDescription text={item.description} />}
    </CardItemWithActions>
  )
}

const renderItem = (item: Article) => <BuildItem key={item.id} item={item} />

function DashboardToggle({ meta }: Pick<CardPropsType, 'meta'>) {
  const selected = useUserPreferences((state) => state.cards.some((c) => c.name === meta.value))
  const action = selected
    ? 'Remove ' + meta.label + ' from dashboard'
    : 'Add ' + meta.label + ' to dashboard'
  return (
    <button
      type="button"
      title={action}
      aria-label={action}
      aria-pressed={selected}
      className="icon-control aria-pressed:!text-accent"
      onClick={async () => {
        if (!selected) {
          try {
            await requestSites(selectedSites([meta]))
          } catch (error) {
            showToast(
              error instanceof Error ? error.message : 'Could not add this source.',
              'error'
            )
            return
          }
        }
        const { addCard, removeCard } = useUserPreferences.getState()
        if (selected) removeCard(meta.value)
        else addCard(meta.value, 'supported')
        showToast(meta.label + (selected ? ' removed from dashboard' : ' added to dashboard'))
      }}>
      {selected ? <FiCheck /> : <FiPlus />}
    </button>
  )
}

export default function BuildCard({ preview, ...props }: CardPropsType & { preview?: boolean }) {
  const { meta } = props
  const { ref, isVisible } = useLazyListLoad()
  const { data, error, isPending, refetch } = useQuery({
    ...articlesQuery(meta.value, {}),
    enabled: isVisible,
  })
  return (
    <Card
      ref={ref}
      {...props}
      titleComponent={
        <ClickableItem link={meta.link!} className="min-w-0 hover:text-accent">
          <span className="block truncate">{meta.label}</span>
          <span className="block truncate text-xs font-normal tracking-normal text-text-secondary">
            {meta.subtitle}
          </span>
        </ClickableItem>
      }
      settingsComponent={preview ? <DashboardToggle meta={meta} /> : <CardSettings meta={meta} />}>
      <ListComponent
        items={data}
        limit={data?.length}
        error={error}
        retry={() => void refetch()}
        sourceLink={meta.link}
        isLoading={isPending}
        renderItem={renderItem}
      />
    </Card>
  )
}
