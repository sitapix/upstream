import { FiColumns, FiGrid, FiMonitor, FiMoon, FiSun } from 'react-icons/fi'
import { Footer } from 'src/components/Layout/Footer'
import { SettingsContentLayout } from 'src/components/Layout/SettingsContentLayout'
import { useIsMobile } from 'src/providers/useIsMobile'
import { useUserPreferences } from 'src/stores/preferences'
import type { Layout, Theme } from 'src/types'
import { SettingsChoices, SettingsToggle } from './Controls'

const layouts = [
  { value: 'cards', label: 'Columns', icon: <FiColumns /> },
  { value: 'grid', label: 'Combined feed', icon: <FiGrid /> },
] as const
const columns = [1, 2, 3, 4, 5, 6].map((value) => ({ value, label: String(value) }))
const themes = [
  { value: 'light', label: 'Light', icon: <FiSun /> },
  { value: 'dark', label: 'Dark', icon: <FiMoon /> },
  { value: 'system', label: 'System', icon: <FiMonitor /> },
] as const

export default function GeneralSettings(): React.JSX.Element {
  const mobile = useIsMobile()
  const preferences = useUserPreferences()

  return (
    <SettingsContentLayout
      title="General settings"
      description="Choose how your dashboard looks and how links open.">
      <section>
        <h2 className="section-title mb-1">Appearance</h2>
        <SettingsChoices<Layout>
          title="Layout"
          value={preferences.layout}
          options={layouts}
          onChange={preferences.setLayout}
        />
        {preferences.layout === 'cards' && !mobile && (
          <SettingsChoices
            title="Maximum columns"
            value={preferences.maxVisibleCards}
            options={columns}
            onChange={preferences.setMaxVisibleCards}
            hint="Narrow windows show fewer columns."
          />
        )}
        <SettingsChoices<Theme>
          title="Theme"
          value={preferences.theme}
          options={themes}
          onChange={preferences.setTheme}
        />
      </section>
      <section>
        <h2 className="section-title mb-1">Reading</h2>
        <SettingsToggle
          title="Open links in a new tab"
          checked={preferences.openLinksNewTab}
          onChange={preferences.setOpenLinksNewTab}
        />
        <SettingsToggle
          title="Display read posts"
          checked={preferences.showReadPosts}
          onChange={preferences.setShowReadPosts}
        />
        <SettingsToggle
          title="Compact mode"
          checked={preferences.listingMode === 'compact'}
          onChange={(checked) => preferences.setListingMode(checked ? 'compact' : 'normal')}
        />
      </section>
      <Footer />
    </SettingsContentLayout>
  )
}
