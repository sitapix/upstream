import { VscStarFull } from 'react-icons/vsc'
import { CardMetaItem, ColoredLanguageItem, PostTime } from 'src/components/Elements'
import type { Repository, TrendingPeriod } from 'src/types'

const periods: Record<TrendingPeriod, string> = {
  daily: 'today',
  weekly: 'this week',
  monthly: 'this month',
}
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

export function RepoStats({ item }: { item: Repository }) {
  const { stars_count: stars, published_at: created } = item
  return (
    <>
      <CardMetaItem noWrap title={repoDetails(item)} icon={<VscStarFull />}>
        <span aria-hidden="true">{shortCount.format(stars).replace('K', 'k')}</span>
        <span className="sr-only">{stars.toLocaleString()} stars</span>
      </CardMetaItem>
      {item.period && item.stars_in_range !== undefined && (
        <CardMetaItem noWrap className={item.stars_in_range > 0 ? 'font-medium !text-success' : ''}>
          +{item.stars_in_range.toLocaleString()}
          <span className="sr-only"> stars</span> {periods[item.period]}
        </CardMetaItem>
      )}
      {!!created && <PostTime timestamp={created} label="Created" />}
      {item.technology && <ColoredLanguageItem language={item.technology} />}
    </>
  )
}
