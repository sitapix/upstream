import { useUserPreferences } from 'src/stores/preferences'
import { VscRepoForked, VscStarFull } from 'react-icons/vsc'
import { CardMetaItem, ColoredLanguageItem, PostTime } from 'src/components/Elements'
import type { Repository } from 'src/types'

const shortCount = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })

export function RepoName({ title }: { title: string }) {
  const slash = title.indexOf('/') + 1
  return (
    <span>
      <span className="repo-owner">{title.slice(0, slash)}</span>
      <span className="font-semibold">{title.slice(slash)}</span>
    </span>
  )
}

export function repoDetails(item: Repository) {
  return (
    item.stars_count.toLocaleString() + ' stars · ' + item.forks_count.toLocaleString() + ' forks'
  )
}

export function RepoStats({ item, compact = false }: { item: Repository; compact?: boolean }) {
  const forks = useUserPreferences(
    ({ cardsSettings: { github } }) =>
      github?.sortBy === 'forks_count' && github.dateRange !== 'rising'
  )
  const count = forks ? item.forks_count : item.stars_count
  return (
    <>
      <CardMetaItem
        noWrap
        title={repoDetails(item)}
        icon={forks ? <VscRepoForked /> : <VscStarFull />}>
        <span aria-hidden="true">{shortCount.format(count).replace('K', 'k')}</span>
        <span className="sr-only">
          {count.toLocaleString()} {forks ? 'forks' : 'stars'}
        </span>
      </CardMetaItem>
      {!compact && !!item.published_at && (
        <PostTime timestamp={item.published_at} label="Created" />
      )}
      {!compact && item.technology && <ColoredLanguageItem language={item.technology} />}
    </>
  )
}
