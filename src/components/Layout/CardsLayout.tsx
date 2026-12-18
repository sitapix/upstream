import { lazy, useState } from 'react'
import { useIsMobile } from 'src/providers/useIsMobile'
import type { SupportedCardType } from 'src/types'
import { UserTags } from '../Elements/UserTags'
import { ScrollCardsNavigator } from './ScrollCardsNavigator'

// Load the selected layout and its card modules together. Mobile skips drag-and-drop.
const MobileCards = lazy(() => import('./MobileCards'))
const DesktopCards = lazy(() => import('./DesktopCards'))

export const CardsLayout = ({ sources }: { sources: SupportedCardType[] }) => {
  const mobile = useIsMobile()
  const [selected, setSelected] = useState(sources[0]?.value)
  const [container, setContainer] = useState<HTMLDivElement | null>(null)

  if (mobile) {
    return (
      <div className="min-h-0 flex-1">
        <MobileCards sources={sources} selected={selected} onSelect={setSelected} />
      </div>
    )
  }
  return (
    <>
      <UserTags>
        <ScrollCardsNavigator container={container} />
      </UserTags>
      <div
        ref={setContainer}
        data-cards-container="true"
        className="cards-track relative box-border flex h-full flex-1 flex-nowrap gap-[var(--cards-gap)] overflow-x-auto overflow-y-hidden pb-4 min-h-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <DesktopCards sources={sources} container={container} />
      </div>
    </>
  )
}
