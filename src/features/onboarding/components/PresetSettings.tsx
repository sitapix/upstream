// Modified by the Upstream project from Hackertab (Apache-2.0).
import { SettingsContentLayout } from 'src/components/Layout/SettingsContentLayout'
import { HelloTab } from './steps/HelloTab'
import './setup.css'

export default function PresetSettings() {
  return (
    <SettingsContentLayout
      title="Presets"
      description="Preview a different focus or build your own. Your dashboard stays the same until you apply a preset.">
      <HelloTab editing />
    </SettingsContentLayout>
  )
}
