// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useEffect, useMemo, useState } from 'react'
import { FaBuilding, FaEnvelope, FaRss, FaUsers } from 'react-icons/fa'
import { FiCheck } from 'react-icons/fi'
import { Button, ChipsSet, ConfirmModal, Modal, showToast } from 'src/components/Elements'
import { SettingsContentLayout } from 'src/components/Layout/SettingsContentLayout'
import { matchesText } from 'src/features/search/matches'
import { selectedSites } from 'src/features/sources/access'
import { requestSites } from 'src/features/sources/permissions'
import { BUILD_TARGET } from 'src/config'
import { availableCards, SUPPORTED_CARDS } from 'src/config/supportedCards'
import { useUserPreferences } from 'src/stores/preferences'
import type { Option } from 'src/types'
import { CategoryButton, groupOptions, toggleCategory } from './CategoryButton'
import { RssSetting } from './RssSetting'

const SOURCE_GROUPS = [
  { value: 'rss', label: 'Custom RSS Feeds', icon: <FaRss /> },
  { value: 'platforms', label: 'Platforms & Forums', icon: <FaUsers /> },
  { value: 'company-blogs', label: 'Engineering & Security Blogs', icon: <FaBuilding /> },
  { value: 'newsletters', label: 'Newsletters', icon: <FaEnvelope /> },
]

export default function SourceSettings() {
  const { cards, addCard, removeCard, deleteFeed, userCustomCards } = useUserPreferences()
  const [query, setQuery] = useState('')
  const [onlySelected, setOnlySelected] = useState(false)
  const [showAddSource, setShowAddSource] = useState(false)
  const [addedFeed, setAddedFeed] = useState<string | null>(null)
  const [expandedCategories, setExpandedCategories] = useState(
    SOURCE_GROUPS.map((group) => group.value)
  )
  const [confirmDelete, setConfirmDelete] = useState<Option | null>(null)
  const selected = new Set(availableCards(cards, userCustomCards, 'grid').map((card) => card.value))

  function revealFeed(value: string) {
    setShowAddSource(false)
    setQuery('')
    setExpandedCategories((groups) => (groups.includes('rss') ? groups : [...groups, 'rss']))
    setAddedFeed(value)
  }

  useEffect(() => {
    if (!addedFeed) return
    document.getElementById('feed-' + addedFeed)?.focus()
    setAddedFeed(null)
  }, [addedFeed])

  async function toggle(value: string, active: boolean) {
    const feed = userCustomCards.find((card) => card.value === value)
    const source = feed ?? SUPPORTED_CARDS.find((card) => card.value === value)
    if (!source) return
    if (!active) return removeCard(value, source.label)
    try {
      await requestSites(selectedSites([source]))
      addCard(value, source.type)
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not enable this source.', 'error')
    }
  }

  const groupedSources = useMemo(() => {
    const feeds = userCustomCards.map((source) => ({ ...source, icon: <FaRss /> }))
    return groupOptions([...SUPPORTED_CARDS, ...feeds], (source) =>
      source.type === 'rss' ? 'rss' : source.category || 'platforms'
    )
  }, [userCustomCards])

  const filtering = !!query.trim() || onlySelected
  const groups = SOURCE_GROUPS.map((group) => ({
    ...group,
    options: (groupedSources[group.value] ?? []).filter(
      (source) =>
        (!onlySelected || selected.has(source.value)) &&
        matchesText(query, source.label, source.subtitle, group.label, source.feedUrl)
    ),
  })).filter((group) => group.options.length > 0)

  return (
    <SettingsContentLayout
      title="Sources"
      description={
        BUILD_TARGET === 'extension'
          ? 'Turn feeds on or off anytime. Some publishers need site access.'
          : 'Turn feeds on or off anytime, or add a public RSS or Atom feed.'
      }
      actions={
        <>
          <Button className="shrink-0 whitespace-nowrap" onClick={() => setShowAddSource(true)}>
            <FaRss aria-hidden="true" />
            Add RSS feed
          </Button>
          <a
            href="#/"
            className="pressable inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-white hover:bg-[var(--control-blue-hover)] md:min-h-10">
            <FiCheck aria-hidden="true" />
            Done
          </a>
        </>
      }>
      <Modal
        showModal={showAddSource}
        onClose={() => setShowAddSource(false)}
        header={{ title: 'Add RSS feed', icon: <FaRss /> }}>
        <RssSetting active={showAddSource} onAdded={revealFeed} />
      </Modal>
      <ConfirmModal
        showModal={!!confirmDelete}
        title={confirmDelete ? `Delete ${confirmDelete.label}?` : 'Delete feed?'}
        description={`This removes ${confirmDelete?.feedUrl ?? 'the feed'} from your saved sources and dashboard.`}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete) return
          deleteFeed(confirmDelete.value)
          showToast('Feed deleted')
          setConfirmDelete(null)
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          className="filter-input min-w-40! flex-1"
          placeholder="Find a source"
          aria-label="Find a source"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="segments flex" role="group" aria-label="Filter sources">
          <button
            type="button"
            className="px-3 text-sm"
            aria-pressed={!onlySelected}
            onClick={() => setOnlySelected(false)}>
            All sources
          </button>
          <button
            type="button"
            className="gap-1.5 px-3 text-sm"
            aria-pressed={onlySelected}
            onClick={() => setOnlySelected(true)}>
            Selected <span className="tabular-nums">{selected.size}</span>
          </button>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        {!groups.length && (
          <div className="p-4 text-center text-sm text-text-secondary" role="status">
            <p>
              {onlySelected && !selected.size ? 'No sources selected.' : 'No matching sources.'}
            </p>
            <button
              type="button"
              className="min-h-11 font-medium text-accent hover:underline"
              onClick={() => {
                setOnlySelected(false)
                setQuery('')
              }}>
              Show all sources
            </button>
          </div>
        )}
        {groups.map(({ value: category, label, icon, options }) => {
          const expanded = filtering || expandedCategories.includes(category)
          const id = `source-group-${category}`
          const rss = category === 'rss'
          return (
            <div key={category} className={expanded ? 'pb-2 last:pb-0' : undefined}>
              {filtering ? (
                <h2 className="mb-2 font-semibold">{label}</h2>
              ) : (
                <CategoryButton
                  label={label}
                  icon={icon}
                  expanded={expanded}
                  controls={expanded ? id : undefined}
                  onToggle={() =>
                    setExpandedCategories((current) => toggleCategory(current, category))
                  }
                />
              )}
              {expanded && (
                <div id={id}>
                  <ChipsSet
                    sources
                    options={options}
                    selected={selected}
                    onRemove={rss ? setConfirmDelete : undefined}
                    onChange={({ value }, active) => void toggle(value, active)}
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
