// Modified by the Upstream project from Hackertab (Apache-2.0).
import React from 'react'
import { DashboardFeed } from 'src/features/feed/components/DashboardFeed'
import { Spinner } from 'src/components/Elements/Spinner'
import { Toast } from 'src/components/Elements/Toast'
import { useVisits } from 'src/stores/visits'
import { useBookmarks } from 'src/stores/bookmarks'
import { useUserPreferences } from 'src/stores/preferences'
import { useReadPosts } from 'src/stores/readPosts'
import { syncLocalStores } from 'src/utils/LocalStateStorage'
import { applyThemePreference } from 'src/utils/ThemeUtils'
import { OfflineNotice } from 'src/components/List/FeedStatus'
import { Header } from './Header'

export function AppLayout({ pathname, children }: { pathname: string; children: React.ReactNode }) {
  // Start the page as a transition so fast local chunks can replace the
  // loader immediately without waiting for a second Suspense reveal.
  const ready = React.useDeferredValue(true, false)
  const completed = useUserPreferences((state) => state.onboardingCompleted)
  const theme = useUserPreferences((state) => state.theme)
  React.useLayoutEffect(() => applyThemePreference(theme), [theme])
  React.useEffect(
    () => syncLocalStores(useUserPreferences, useBookmarks, useReadPosts, useVisits),
    []
  )
  const settingUp = !completed && !pathname.startsWith('/settings')
  const loading = (
    <div
      role="status"
      aria-label="Loading"
      className="flex h-full w-full items-center justify-center">
      <Spinner className="size-10 text-accent" />
    </div>
  )
  // The search dialog in the header shares the exact stories visible on the dashboard.
  const Provider = completed && pathname === '/' ? DashboardFeed : React.Fragment
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <div className="flex min-h-0 w-full max-w-[3000px] flex-1 flex-col text-text-primary xl:mx-auto [@media(min-width:1800px)]:max-w-[1800px] [@media(min-width:2048px)]:max-w-[3000px]">
        <Provider>
          {!settingUp && <Header pathname={pathname} />}
          {!settingUp && !pathname.startsWith('/settings') && <OfflineNotice />}
          <div id="content" tabIndex={-1} className="min-h-0 flex-1">
            <React.Suspense fallback={loading}>{ready ? children : loading}</React.Suspense>
          </div>
        </Provider>
      </div>
      <Toast />
    </div>
  )
}
