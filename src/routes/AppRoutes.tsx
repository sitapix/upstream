import { lazy, useDeferredValue, useEffect, useSyncExternalStore } from 'react'
import { App } from 'src/App'
import { AppLayout } from 'src/components/Layout/AppLayout'
import { SettingsLayout } from 'src/components/Layout/SettingsLayout'
import { settingsPages } from './settings'

const SocialDiscovery = lazy(() => import('src/features/social/SocialDiscovery'))
const Builds = lazy(() => import('src/features/builds/Builds'))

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
  const [path, ...query] = hash.slice(1).split('#', 1)[0].split('?')
  const route = normalizePath(path)
  const pathname = route === '/settings' ? '/settings/general' : route
  const page = settingsPages.find((entry) => entry.path === pathname)

  useEffect(() => {
    if (route === '/settings' && location.hash === hash) location.replace('#/settings/general')
  }, [route, hash])

  let content: React.JSX.Element
  if (page) {
    content = <SettingsLayout page={page} />
  } else if (pathname === '/builds') {
    content = <Builds />
  } else if (pathname === '/social') {
    const view = new URLSearchParams(query.join('?')).get('view')
    content = <SocialDiscovery tech={view !== 'projects'} />
  } else {
    content = <App />
  }
  return <AppLayout pathname={pathname}>{content}</AppLayout>
}
