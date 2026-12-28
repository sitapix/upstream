// Modified by the Upstream project from Hackertab (Apache-2.0).
import { FiBookmark, FiColumns, FiGrid, FiSettings } from 'react-icons/fi'
import { SearchButton } from 'src/features/search/SearchButton'
import { useIsMobile } from 'src/providers/useIsMobile'
import { useUserPreferences } from 'src/stores/preferences'
import { Brand, SkipLink } from './Brand'
import { MobileNavigation } from './SettingsLayout/SettingsNavigation'

const destinations = [
  { path: '/', label: 'Dashboard' },
  { path: '/settings/sources', label: 'Sources' },
  { path: '/settings/topics', label: 'Topics' },
]

const layouts = [
  { value: 'cards', label: 'Columns', icon: FiColumns },
  { value: 'grid', label: 'Feed', icon: FiGrid },
] as const

export function Header({ pathname }: { pathname: string }): React.JSX.Element {
  const mobile = useIsMobile()
  const layout = useUserPreferences((state) => state.layout)
  const setLayout = useUserPreferences((state) => state.setLayout)

  return (
    <header className="workspace-bar mx-[var(--page-gutter)] flex shrink-0 items-center gap-1 md:gap-4">
      <SkipLink />
      {mobile && <MobileNavigation current={pathname} />}
      <Brand />
      <nav aria-label="Workspace" className="workspace-nav hidden items-center gap-1 md:flex">
        {destinations
          .filter(({ path }) => pathname === '/' || path === '/')
          .map(({ path, label }) => (
            <a
              key={path}
              href={'#' + path}
              aria-current={pathname === path ? 'page' : undefined}
              className="pressable inline-flex min-h-9 items-center rounded-lg px-3 text-sm font-medium text-text-secondary hover:bg-button-bg hover:text-text-primary pointer-coarse:min-h-11">
              {label}
            </a>
          ))}
      </nav>
      {pathname === '/' && <SearchButton />}
      <div className="workspace-tools ml-auto flex items-center">
        {pathname === '/' && (
          <div className="segments mr-1 flex md:mr-3" role="group" aria-label="Dashboard layout">
            {layouts.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                title={value === 'grid' ? 'Combined feed' : label}
                aria-label={value === 'grid' ? 'Combined feed' : label}
                aria-pressed={layout === value}
                className="gap-1.5 px-2 md:px-3"
                onClick={() => setLayout(value)}>
                <Icon aria-hidden="true" className="size-4" />
                <span className="hidden lg:inline">{label}</span>
              </button>
            ))}
          </div>
        )}
        <a
          href="#/settings/bookmarks"
          aria-current={pathname === '/settings/bookmarks' ? 'page' : undefined}
          className="icon-control"
          aria-label="Bookmarks"
          title="Bookmarks">
          <FiBookmark />
        </a>
        <a
          href="#/settings/general"
          aria-current={pathname === '/settings/general' ? 'page' : undefined}
          className="icon-control max-[460px]:hidden!"
          aria-label="Settings"
          title="Settings">
          <FiSettings />
        </a>
      </div>
    </header>
  )
}
