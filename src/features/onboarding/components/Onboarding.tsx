// Modified by the Upstream project from Hackertab (Apache-2.0).
import { FiMoon, FiSun } from 'react-icons/fi'
import { Brand, SkipLink } from 'src/components/Layout/Brand'
import { useUserPreferences } from 'src/stores/preferences'
import { resolveThemePreference } from 'src/utils/ThemeUtils'
import { HelloTab } from './steps/HelloTab'
import './setup.css'

export default function Onboarding() {
  const { theme, setTheme } = useUserPreferences()
  const dark = resolveThemePreference(theme) === 'dark'
  const switchTheme = dark ? 'Switch to light theme' : 'Switch to dark theme'

  return (
    <div className="setup">
      <header className="nav">
        <div className="wrap">
          <SkipLink />
          <Brand linked={false} />
          <button
            type="button"
            className="icon-control"
            aria-label={switchTheme}
            title={switchTheme}
            onClick={() => setTheme(dark ? 'light' : 'dark')}
          >
            {dark ? <FiSun /> : <FiMoon />}
          </button>
        </div>
      </header>
      <main id="top" tabIndex={-1}>
        <section className="hero">
          <HelloTab />
        </section>
      </main>
    </div>
  )
}
