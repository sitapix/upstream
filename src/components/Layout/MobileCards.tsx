import {
  MobileSourceNavigation,
  type MobileSourceNavigationProps,
} from '../Elements/MobileSourceNavigation'
import { ArticleCard } from 'src/features/cards/components/ArticleCard'

export default function MobileCards({ sources, selected, onSelect }: MobileSourceNavigationProps) {
  const active = sources.find((source) => source.value === selected) ?? sources[0]
  if (!active) return null
  const Component = active.component || ArticleCard
  return (
    <Component
      key={active.value}
      meta={active}
      mobileNavigation={
        <MobileSourceNavigation sources={sources} selected={active.value} onSelect={onSelect} />
      }
    />
  )
}
