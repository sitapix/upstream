import { lazy, type ReactNode, useLayoutEffect, useState } from 'react'
import { useIsMobile } from 'src/providers/useIsMobile'
import { useUserPreferences } from 'src/stores/preferences'
import type { SupportedCardType } from 'src/types'
import { UserTags } from '../Elements/UserTags'
import { ScrollCardsNavigator } from './ScrollCardsNavigator'

// Load the selected layout and its card modules together. Mobile skips drag-and-drop.
const MobileCards = lazy(() => import('./MobileCards'))
const DesktopCards = lazy(() => import('./DesktopCards'))

export const CardsLayout = ({ sources }: { sources: SupportedCardType[] }) => {
  const mobile = useIsMobile()
  return (
    <CardTrack sources={sources} dashboard header={(controls) => <UserTags>{controls}</UserTags>}>
      {(container) =>
        mobile ? (
          <MobileCards sources={sources} />
        ) : (
          <DesktopCards sources={sources} container={container} />
        )
      }
    </CardTrack>
  )
}

export function CardTrack({
  sources,
  dashboard = false,
  header,
  children,
}: {
  sources: SupportedCardType[]
  dashboard?: boolean
  header: (controls: ReactNode) => ReactNode
  children: (container: HTMLDivElement | null) => ReactNode
}) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null)
  const maxVisibleCards = useUserPreferences((state) => state.maxVisibleCards)
  const columns = Math.max(1, Math.min(sources.length, maxVisibleCards))
  useLayoutEffect(() => {
    document.documentElement.style.setProperty('--user-cards-count', String(columns))
  }, [columns])

  return (
    <>
      {header(
        <ScrollCardsNavigator sources={sources} dashboard={dashboard} container={container} />
      )}
      <div
        ref={setContainer}
        data-cards-container="true"
        className="cards-track relative box-border flex h-full flex-1 flex-nowrap gap-[var(--cards-gap)] overflow-x-auto overscroll-x-contain overflow-y-hidden pb-4 min-h-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children(container)}
      </div>
    </>
  )
}
