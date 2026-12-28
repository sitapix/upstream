// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useDeferredValue, useEffect, useSyncExternalStore } from 'react'
import { App } from 'src/App'
import { AppLayout } from 'src/components/Layout/AppLayout'
import { SettingsLayout } from 'src/components/Layout/SettingsLayout'
import { settingsPages } from './settings'

function subscribe(notify: () => void) {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

function normalizePath(path: string) {
  try {
    path = decodeURI(path)
  } catch {
    // Leave malformed escapes unmatched so the dashboard still loads.
  }
  return '/' + path.replace(/^\/|\/+$/g, '').toLowerCase()
}

export function AppRoutes() {
  const hash = useDeferredValue(useSyncExternalStore(subscribe, () => location.hash))
  const [path] = hash.slice(1).split('#', 1)[0].split('?')
  const route = normalizePath(path)
  const requested = route === '/settings' ? '/settings/general' : route
  const page = settingsPages.find((entry) => entry.path === requested)

  useEffect(() => {
    if (route === '/settings' && location.hash === hash) location.replace('#/settings/general')
  }, [route, hash])

  const pathname = page?.path ?? '/'
  const content = page ? <SettingsLayout page={page} /> : <App />
  return <AppLayout pathname={pathname}>{content}</AppLayout>
}
