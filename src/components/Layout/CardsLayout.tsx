// Modified by the Upstream project from Hackertab (Apache-2.0).
import { lazy, useLayoutEffect, useState } from 'react'
import { useIsMobile } from 'src/providers/useIsMobile'
import { useUserPreferences } from 'src/stores/preferences'
import type { SupportedCardType } from 'src/types'
import { UserTags } from '../Elements/UserTags'
import { ScrollCardsNavigator } from './ScrollCardsNavigator'

// Load the selected layout and its card modules together. Mobile skips drag-and-drop.
const MobileCards = lazy(() => import('./MobileCards'))
const DesktopCards = lazy(() => import('./DesktopCards'))

let leadingSource: string | undefined

export const CardsLayout = ({ sources }: { sources: SupportedCardType[] }) => {
  const mobile = useIsMobile()
  const [container, setContainer] = useState<HTMLDivElement | null>(null)
  const maxVisibleCards = useUserPreferences((state) => state.maxVisibleCards)
  const columns = Math.max(1, Math.min(sources.length, maxVisibleCards))
  useLayoutEffect(() => {
    document.documentElement.style.setProperty('--user-cards-count', String(columns))
  }, [columns])

  useLayoutEffect(() => {
    if (!container) return
    const wrappers = () =>
      Array.from(container.querySelectorAll<HTMLElement>(':scope > [data-card-wrapper]'))
    const saved = wrappers().find((el) => el.dataset.cardWrapper === leadingSource)
    if (saved) container.scrollLeft = saved.offsetLeft
    const remember = () => {
      const left = container.scrollLeft
      const column = wrappers().find((el) => el.offsetLeft + el.offsetWidth / 2 > left)
      leadingSource = column?.dataset.cardWrapper
    }
    container.addEventListener('scroll', remember, { passive: true })
    return () => container.removeEventListener('scroll', remember)
  }, [container, mobile])

  return (
    <>
      <UserTags>
        <ScrollCardsNavigator sources={sources} container={container} />
      </UserTags>
      <div
        ref={setContainer}
        data-cards-container="true"
        data-columns={columns}
        className="cards-track relative box-border flex h-full flex-1 flex-nowrap gap-[var(--cards-gap)] overflow-x-auto overscroll-x-contain overflow-y-hidden pb-4 min-h-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {mobile ? (
          <MobileCards sources={sources} />
        ) : (
          <DesktopCards sources={sources} container={container} />
        )}
      </div>
    </>
  )
}
