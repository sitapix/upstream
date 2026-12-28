// Modified by the Upstream project from Hackertab (Apache-2.0).
import { SettingsContentLayout } from 'src/components/Layout/SettingsContentLayout'
import { useUserPreferences } from 'src/stores/preferences'
import { TopicPicker } from './TopicPicker'

export default function TopicSettings(): React.JSX.Element {
  const { userSelectedTags, occupation, updateTopics } = useUserPreferences()
  return (
    <SettingsContentLayout
      title="Your topics"
      description="Changes save automatically. Topics filter or prioritize posts on GitHub, DEV.to, Medium, freeCodeCamp and Upcoming events."
      actions={
        <a
          href="#/"
          className="pressable inline-flex min-h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-white hover:bg-[var(--control-blue-hover)]">
          Done
        </a>
      }>
      <TopicPicker tags={userSelectedTags} focus={occupation} onChange={updateTopics} />
    </SettingsContentLayout>
  )
}
