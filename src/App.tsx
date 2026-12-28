// Modified by the Upstream project from Hackertab (Apache-2.0).
import { DashboardFeed } from 'src/features/feed/components/DashboardFeed'
import { lazy, useMemo } from 'react'
import { UserTags } from 'src/components/Elements/UserTags'
import { CardsLayout } from 'src/components/Layout/CardsLayout'
import { availableCards } from 'src/config/supportedCards'
import { useUserPreferences } from 'src/stores/preferences'
import { classes } from 'src/utils/classes'

const Feed = lazy(() => import('src/features/feed/components/Feed'))
const Onboarding = lazy(() => import('src/features/onboarding/components/Onboarding'))

export function App(): React.JSX.Element {
  const cards = useUserPreferences((state) => state.cards)
  const userCustomCards = useUserPreferences((state) => state.userCustomCards)
  const layout = useUserPreferences((state) => state.layout)
  const onboardingCompleted = useUserPreferences((state) => state.onboardingCompleted)
  const sources = useMemo(
    () => availableCards(cards, userCustomCards, layout),
    [cards, userCustomCards, layout]
  )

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
      <div className="mx-[var(--page-gutter)] flex min-h-0 flex-1 flex-col pb-4">
        <UserTags />
        <Feed />
      </div>
    )
  } else {
    content = <CardsLayout sources={sources} />
  }

  return (
    <main
      className={classes(
        'relative flex h-full min-h-0 flex-col',
        layout === 'cards' && 'mx-[var(--page-gutter)]'
      )}>
      <h1 className="sr-only">Developer news dashboard</h1>
      {sources.length ? <DashboardFeed>{content}</DashboardFeed> : content}
    </main>
  )
}
