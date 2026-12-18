import { FiBookmark, FiColumns, FiGrid, FiHome, FiRadio, FiSettings } from 'react-icons/fi'
import { useIsMobile } from 'src/providers/useIsMobile'
import { useUserPreferences } from 'src/stores/preferences'
import { Brand, SkipLink } from './Brand'
import { MobileNavigation } from './SettingsLayout/SettingsNavigation'

export const Header = ({ pathname }: { pathname: string }) => {
  const mobile = useIsMobile()
  const layout = useUserPreferences((state) => state.layout)
  const setLayout = useUserPreferences((state) => state.setLayout)
  const home = pathname === '/'
  const columns = layout === 'cards'
  const viewLabel = columns ? 'Switch to combined feed' : 'Switch to columns'

  return (
    <header className="workspace-header shrink-0">
      <div className="workspace-bar mx-[var(--page-gutter)] flex items-center gap-2 md:gap-4">
        <SkipLink />
        {mobile && <MobileNavigation current={pathname} />}
        <Brand />
        <nav aria-label="Workspace" className="workspace-actions ml-auto flex items-center gap-2">
          <a
            href={home ? '#/social' : '#/'}
            aria-label={home ? 'Social discovery' : 'Dashboard'}
            title={home ? 'Social discovery' : 'Dashboard'}
            className="icon-control !inline-flex items-center justify-center gap-2 md:px-3"
          >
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
                onClick={() => setLayout(columns ? 'grid' : 'cards')}
              >
                {columns ? <FiGrid /> : <FiColumns />}
              </button>
            )}
            <a
              href="#/settings/bookmarks"
              aria-current={pathname === '/settings/bookmarks' ? 'page' : undefined}
              className="icon-control"
              aria-label="Bookmarks"
              title="Bookmarks"
            >
              <FiBookmark />
            </a>
            <a
              href="#/settings/general"
              aria-current={pathname === '/settings/general' ? 'page' : undefined}
              className="icon-control"
              aria-label="Settings"
              title="Settings"
            >
              <FiSettings />
            </a>
          </div>
        </nav>
      </div>
    </header>
  )
}
