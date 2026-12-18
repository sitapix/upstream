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
const columns = [3, 4, 5, 6].map((value) => ({ value, label: String(value) }))
const themes = [
  { value: 'light', label: 'Light', icon: <FiSun /> },
  { value: 'dark', label: 'Dark', icon: <FiMoon /> },
  { value: 'system', label: 'System', icon: <FiMonitor /> },
] as const

export default function GeneralSettings() {
  const mobile = useIsMobile()
  const {
    layout,
    setLayout,
    maxVisibleCards,
    setMaxVisibleCards,
    openLinksNewTab,
    listingMode,
    theme,
    showReadPosts,
    setTheme,
    setListingMode,
    setOpenLinksNewTab,
    setShowReadPosts,
  } = useUserPreferences()

  return (
    <SettingsContentLayout
      title="General settings"
      description="Choose how your dashboard looks and how links open.">
      <div>
        <SettingsChoices<Layout>
          title="Layout"
          value={layout}
          options={layouts}
          onChange={setLayout}
        />
        {layout === 'cards' && !mobile && (
          <SettingsChoices
            title="Maximum columns"
            value={maxVisibleCards}
            options={columns}
            onChange={setMaxVisibleCards}
            hint="Narrow windows show fewer columns."
          />
        )}
        <SettingsChoices<Theme> title="Theme" value={theme} options={themes} onChange={setTheme} />
        <SettingsToggle
          title="Open links in a new tab"
          checked={openLinksNewTab}
          onChange={setOpenLinksNewTab}
        />
        <SettingsToggle
          title="Display read posts"
          checked={showReadPosts}
          onChange={setShowReadPosts}
        />
        <SettingsToggle
          title="Compact mode"
          checked={listingMode === 'compact'}
          onChange={(checked) => setListingMode(checked ? 'compact' : 'normal')}
        />
        <Footer />
      </div>
    </SettingsContentLayout>
  )
}
