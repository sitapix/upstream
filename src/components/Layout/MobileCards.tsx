// Modified by the Upstream project from Hackertab (Apache-2.0).
import { ArticleCard } from 'src/features/cards/components/ArticleCard'
import type { SupportedCardType } from 'src/types'

// Keep mounted columns in the native scroll track so swiping back restores the reading position.
export default function MobileCards({ sources }: { sources: SupportedCardType[] }) {
  return sources.map((card) => {
    const Component = card.component || ArticleCard
    return (
      <div
        key={card.value}
        data-card-wrapper={card.value}
        tabIndex={-1}
        aria-label={card.label}
        role="region">
        <Component meta={card} />
      </div>
    )
  })
}
