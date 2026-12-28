import { VscStarFull } from 'react-icons/vsc'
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

export function RepoStats({ item }: { item: Repository }) {
  const { stars_count: stars, published_at: created } = item
  return (
    <>
      <CardMetaItem noWrap title={repoDetails(item)} icon={<VscStarFull />}>
        <span aria-hidden="true">{shortCount.format(stars).replace('K', 'k')}</span>
        <span className="sr-only">{stars.toLocaleString()} stars</span>
      </CardMetaItem>
      {!!created && <PostTime timestamp={created} label="Created" />}
      {item.technology && <ColoredLanguageItem language={item.technology} />}
    </>
  )
}
