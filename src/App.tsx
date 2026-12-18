import clsx from 'clsx'
import { lazy, useLayoutEffect, useMemo } from 'react'
import { useShallow } from 'zustand/shallow'
import { UserTags } from 'src/components/Elements/UserTags'
import { CardsLayout } from 'src/components/Layout/CardsLayout'
import { availableCards } from 'src/config/supportedCards'
import { useUserPreferences } from 'src/stores/preferences'

const Feed = lazy(() => import('src/features/feed/components/Feed'))
const Onboarding = lazy(() => import('src/features/onboarding/components/Onboarding'))

export function App(): React.JSX.Element {
  const { cards, userCustomCards, layout, maxVisibleCards, onboardingCompleted } =
    useUserPreferences(
      useShallow((state) => ({
        cards: state.cards,
        userCustomCards: state.userCustomCards,
        layout: state.layout,
        maxVisibleCards: state.maxVisibleCards,
        onboardingCompleted: state.onboardingCompleted,
      }))
    )
  const sources = useMemo(
    () => availableCards(cards, userCustomCards, layout),
    [cards, userCustomCards, layout]
  )
  const columns = Math.max(1, Math.min(sources.length, maxVisibleCards))

  useLayoutEffect(() => {
    document.documentElement.style.setProperty('--user-cards-count', String(columns))
  }, [columns])

  if (!onboardingCompleted) return <Onboarding />

  let content: React.JSX.Element
  if (!sources.length) {
    content = (
      <div className="m-auto text-center">
        <h2 className="text-xl font-medium">Your dashboard is empty</h2>
        <a
          href="#/settings/sources"
          className="mt-4 inline-flex min-h-11 items-center rounded-md bg-chip-active-bg px-4 font-medium text-chip-active-fg">
          Choose sources
        </a>
      </div>
    )
  } else if (layout === 'grid') {
    content = (
      <div className="mx-[var(--page-gutter)] flex min-h-0 flex-1 flex-col pb-4 max-md:pt-3">
        <UserTags />
        <Feed />
      </div>
    )
  } else {
    content = <CardsLayout sources={sources} />
  }

  return (
    <main
      className={clsx(
        'relative flex h-full min-h-0 flex-col',
        layout === 'cards' && 'md:mx-[var(--page-gutter)]'
      )}>
      <h1 className="sr-only">Developer news dashboard</h1>
      {content}
    </main>
  )
}
