import { FiBookmark, FiColumns, FiGrid, FiHome, FiRadio, FiSettings, FiTool } from 'react-icons/fi'
import { useIsMobile } from 'src/providers/useIsMobile'
import { useUserPreferences } from 'src/stores/preferences'
import { Brand, SkipLink } from './Brand'
import { MobileNavigation } from './SettingsLayout/SettingsNavigation'

export function Header({ pathname }: { pathname: string }): React.JSX.Element {
  const mobile = useIsMobile()
  const layout = useUserPreferences((state) => state.layout)
  const setLayout = useUserPreferences((state) => state.setLayout)
  const home = pathname === '/'
  const destination = home ? 'Social discovery' : 'Dashboard'
  const columns = layout === 'cards'
  const viewLabel = columns ? 'Switch to combined feed' : 'Switch to columns'

  return (
    <header className="shrink-0">
      <div className="workspace-bar mx-[var(--page-gutter)] flex items-center gap-2 md:gap-4">
        <SkipLink />
        {mobile && <MobileNavigation current={pathname} />}
        <Brand />
        <nav aria-label="Workspace" className="workspace-actions ml-auto flex items-center gap-2">
          {pathname !== '/builds' && (
            <a
              href="#/builds"
              aria-label="Builds"
              title="Builds"
              className="icon-control !inline-flex items-center justify-center gap-2 md:px-3">
              <FiTool />
              <span className="hidden text-sm font-medium lg:inline">Builds</span>
            </a>
          )}
          <a
            href={home ? '#/social' : '#/'}
            aria-label={destination}
            title={destination}
            className="icon-control !inline-flex items-center justify-center gap-2 md:px-3">
            {home ? <FiRadio /> : <FiHome />}
            <span className="hidden text-sm font-medium lg:inline">
              {home ? 'Social' : 'Dashboard'}
            </span>
          </a>
          <div className="workspace-tools hidden items-center md:flex">
            {home && (
              <button
                type="button"
                className="icon-control"
                title={viewLabel}
                aria-label={viewLabel}
                onClick={() => setLayout(columns ? 'grid' : 'cards')}>
                {columns ? <FiGrid /> : <FiColumns />}
              </button>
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
              className="icon-control"
              aria-label="Settings"
              title="Settings">
              <FiSettings />
            </a>
          </div>
        </nav>
      </div>
    </header>
  )
}
