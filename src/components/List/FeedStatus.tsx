import { useIsFetching, useQueryClient } from '@tanstack/react-query'
import { useState, useSyncExternalStore } from 'react'
import { FiCheck, FiRefreshCw, FiWifiOff } from 'react-icons/fi'
import { SiteAccessError } from 'src/features/sources/access'
import { requestSites } from 'src/features/sources/permissions'
import { useUserPreferences } from 'src/stores/preferences'
import { showToast } from 'src/stores/ui'

function subscribe(notify: () => void) {
  window.addEventListener('offline', notify)
  window.addEventListener('online', notify)
  return () => {
    window.removeEventListener('offline', notify)
    window.removeEventListener('online', notify)
  }
}

function useOnline() {
  return useSyncExternalStore(subscribe, () => navigator.onLine)
}

export function OfflineNotice() {
  if (useOnline()) return null
  return (
    <div
      role="status"
      className="mx-[var(--page-gutter)] mb-2 flex items-center justify-center gap-2 rounded-lg bg-button-bg px-3 py-2 text-sm text-text-secondary">
      <FiWifiOff className="shrink-0" aria-hidden="true" />
      Offline. Saved stories are available. Feeds will refresh when you reconnect.
    </div>
  )
}

// Large batches of individual campaign reports have their own six-hour lifetime.
const dashboardQueries = {
  type: 'active' as const,
  queryKey: ['direct'],
  predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
    queryKey[1] !== 'kickstarter-detail',
}

export function ReadingControls() {
  const online = useOnline()
  const client = useQueryClient()
  const refreshing = useIsFetching(dashboardQueries) > 0
  const showRead = useUserPreferences((s) => s.showReadPosts)
  const setShowRead = useUserPreferences((s) => s.setShowReadPosts)
  async function refresh() {
    await client.refetchQueries(dashboardQueries, { cancelRefetch: false })
    if (!navigator.onLine) return
    const failed = client
      .getQueryCache()
      .findAll(dashboardQueries)
      .some((q) => q.state.status === 'error')
    if (failed) showToast('Some feeds couldn’t refresh.', 'error')
    else showToast('Feeds refreshed')
  }
  return (
    <div className="reading-tools flex shrink-0 items-center gap-1">
      <button
        type="button"
        className="topic-option pressable inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-text-secondary hover:bg-button-bg hover:text-text-primary pointer-coarse:min-h-11"
        aria-pressed={!showRead}
        title="Show unread posts only"
        onClick={() => setShowRead(!showRead)}>
        {showRead ? (
          <span className="size-2 rounded-full bg-accent" />
        ) : (
          <FiCheck aria-hidden="true" />
        )}
        Unread
      </button>
      <button
        type="button"
        className="icon-control disabled:opacity-60"
        title={online ? 'Refresh feeds' : 'Offline'}
        aria-label="Refresh feeds"
        aria-busy={refreshing}
        disabled={refreshing || !online}
        onClick={refresh}>
        <FiRefreshCw className={refreshing ? 'size-4 animate-spin' : 'size-4'} aria-hidden="true" />
      </button>
    </div>
  )
}

export function FeedRetry({ sites = [], retry }: { sites?: string[]; retry?: () => void }) {
  const client = useQueryClient()
  const [busy, setBusy] = useState(false)
  const online = useOnline()
  if (!online) return null
  const label = busy ? 'Checking…' : sites.length ? 'Allow access' : 'Try again'
  async function refresh() {
    setBusy(true)
    try {
      if (sites.length) {
        await requestSites(sites)
        return
      }
      if (retry) retry()
      else
        await client.refetchQueries(
          {
            type: 'active',
            queryKey: ['direct'],
            predicate: (query) => query.state.status === 'error',
          },
          { cancelRefetch: false }
        )
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not refresh this feed.', 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <button
      type="button"
      disabled={busy}
      onClick={refresh}
      className="min-h-8 px-2 font-semibold text-accent hover:underline disabled:opacity-60">
      {label}
    </button>
  )
}

export function FeedNotice({ failed, sites }: { failed: string[]; sites: string[] }) {
  if (!useOnline() || !failed.length) return null
  return (
    <div
      role="status"
      className="flex shrink-0 items-center justify-between gap-2 px-3 pb-1 text-sm text-text-secondary">
      <span className="truncate" title={failed.join(', ')}>
        Couldn’t refresh {failed.join(', ')}.
      </span>
      <span className="shrink-0">
        <FeedRetry sites={sites} />
      </span>
    </div>
  )
}

export function FeedProblem({
  error,
  retry,
  sites,
}: {
  error: unknown
  retry?: () => void
  sites?: string[]
}) {
  return (
    <div role="status">
      <p>{error instanceof Error ? error.message : String(error)}</p>
      <FeedRetry sites={error instanceof SiteAccessError ? [error.site] : sites} retry={retry} />
    </div>
  )
}

export function NoUnread() {
  const display = useUserPreferences((s) => s.setShowReadPosts)
  return (
    <div role="status" className="m-auto p-4 text-center text-sm text-text-secondary">
      <p>You’re caught up.</p>
      <button
        type="button"
        className="min-h-10 font-medium text-accent hover:underline"
        onClick={() => display(true)}>
        Show read posts
      </button>
    </div>
  )
}

export function OfflineEmpty() {
  return (
    <p role="status" className="m-auto p-5 text-center text-sm text-text-secondary">
      No stories cached for this view.
    </p>
  )
}

export { useOnline }
