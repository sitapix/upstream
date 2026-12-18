import { VscRepoForked, VscStarFull } from 'react-icons/vsc'
import { CardMetaItem, ColoredLanguageItem, PostTime } from 'src/components/Elements'
import type { Repository, TrendingPeriod } from 'src/types'

const periods: Record<TrendingPeriod, string> = {
  daily: 'today',
  weekly: 'this week',
  monthly: 'this month',
}

export function RepoStats({ item }: { item: Repository }) {
  const { stars_count: stars, forks_count: forks, published_at: created } = item
  return (
    <>
      <CardMetaItem noWrap title="Total stars" icon={<VscStarFull />}>
        {stars.toLocaleString()}
        <span className="sr-only"> stars</span>
      </CardMetaItem>
      {item.period && item.stars_in_range !== undefined && (
        <CardMetaItem noWrap className="!text-success">
          +{item.stars_in_range.toLocaleString()}
          <span className="sr-only"> stars</span> {periods[item.period]}
        </CardMetaItem>
      )}
      {!!created && <PostTime timestamp={created} label="Created" />}
      <CardMetaItem noWrap title="Forks" icon={<VscRepoForked />}>
        {forks.toLocaleString()}
        <span className="sr-only"> forks</span>
      </CardMetaItem>
      {item.technology && <ColoredLanguageItem language={item.technology} />}
    </>
  )
}
