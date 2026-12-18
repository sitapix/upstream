import { useMemo, useState } from 'react'
import { FaBuilding, FaEnvelope, FaRss, FaUsers } from 'react-icons/fa'
import { FiTool } from 'react-icons/fi'
import { Button, ChipsSet, ConfirmModal, Modal, showToast } from 'src/components/Elements'
import { SettingsContentLayout } from 'src/components/Layout/SettingsContentLayout'
import { SUPPORTED_CARDS } from 'src/config/supportedCards'
import { useUserPreferences } from 'src/stores/preferences'
import type { Option } from 'src/types'
import { CategoryButton, groupOptions, toggleCategory } from './CategoryButton'
import { RssSetting } from './RssSetting'

const SOURCE_GROUPS = [
  { value: 'platforms', label: 'Platforms & Forums', icon: <FaUsers /> },
  { value: 'builds', label: 'Builds', icon: <FiTool /> },
  { value: 'company-blogs', label: 'Company Blogs', icon: <FaBuilding /> },
  { value: 'newsletters', label: 'Newsletters', icon: <FaEnvelope /> },
  { value: 'rss', label: 'Custom RSS Feeds', icon: <FaRss /> },
]

export default function SourceSettings() {
  const { cards, addCard, removeCard, deleteFeed, userCustomCards, layout } = useUserPreferences()
  const [showAddSource, setShowAddSource] = useState(false)
  const [expandedCategories, setExpandedCategories] = useState(
    SOURCE_GROUPS.map((group) => group.value)
  )
  const [confirmDelete, setConfirmDelete] = useState<Option | null>(null)
  const selected = new Set(cards.map((card) => card.name))

  const groupedSources = useMemo(() => {
    const builtins = SUPPORTED_CARDS.filter((source) => layout !== 'grid' || source.value !== 'ai')
    const feeds = userCustomCards.map((source) => ({ ...source, icon: <FaRss /> }))
    return groupOptions([...builtins, ...feeds], (source) =>
      source.type === 'rss' ? 'rss' : source.category || 'platforms'
    )
  }, [userCustomCards, layout])

  return (
    <SettingsContentLayout
      title="Sources"
      description="Choose which feeds appear on your dashboard."
      actions={
        <Button className="shrink-0 whitespace-nowrap" onClick={() => setShowAddSource(true)}>
          <FaRss aria-hidden="true" />
          Add RSS feed
        </Button>
      }>
      <Modal
        showModal={showAddSource}
        onClose={() => setShowAddSource(false)}
        header={{ title: 'Add RSS feed', icon: <FaRss /> }}>
        <RssSetting active={showAddSource} onAdded={() => setShowAddSource(false)} />
      </Modal>
      <ConfirmModal
        showModal={!!confirmDelete}
        title={confirmDelete ? `Delete ${confirmDelete.label}?` : 'Delete feed?'}
        description="This removes the feed from your saved sources and dashboard."
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete) return
          deleteFeed(confirmDelete.value)
          showToast('Feed deleted')
          setConfirmDelete(null)
        }}
      />
      <div className="flex flex-col gap-2">
        {SOURCE_GROUPS.map(({ value: category, label, icon }) => {
          const options = groupedSources[category]
          if (!options) return null
          const expanded = expandedCategories.includes(category)
          const id = `source-group-${category}`
          const rss = category === 'rss'
          return (
            <div key={category} className={expanded ? 'pb-2 last:pb-0' : undefined}>
              <CategoryButton
                label={label}
                icon={icon}
                expanded={expanded}
                controls={id}
                onToggle={() =>
                  setExpandedCategories((current) => toggleCategory(current, category))
                }
              />
              {expanded && (
                <div id={id}>
                  <ChipsSet
                    sources
                    options={options}
                    selected={selected}
                    onRemove={rss ? setConfirmDelete : undefined}
                    onChange={({ value }, active) => {
                      if (active) addCard(value, rss ? 'rss' : 'supported')
                      else removeCard(value)
                    }}
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </SettingsContentLayout>
  )
}
