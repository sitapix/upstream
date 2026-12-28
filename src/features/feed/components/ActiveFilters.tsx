import { FiX } from 'react-icons/fi'
import { useUserPreferences } from 'src/stores/preferences'
import { useDashboardFeed } from './DashboardFeed'

function FilterChip({ label, remove }: { label: string; remove: () => void }) {
  return (
    <button
      type="button"
      aria-label={'Clear ' + label}
      onClick={remove}
      className="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full bg-chip-bg px-3 text-[0.8125rem] font-medium text-chip-fg hover:bg-button-bg-hover pointer-coarse:min-h-11">
      <span className="truncate">{label}</span>
      <FiX className="shrink-0" aria-hidden="true" />
    </button>
  )
}

export function ActiveFilters({ children }: { children?: React.ReactNode }) {
  const { filters: all, topic, selected } = useDashboardFeed()
  const { clearFilters, setActiveUserTag, layout } = useUserPreferences()
  const filters = layout === 'grid' ? all : all.filter((filter) => filter.kind !== 'view')
  if (!filters.length && !topic) return null
  return (
    <div
      role="group"
      aria-label="Active filters"
      className="active-filters app-scrollbar mb-2 flex max-h-[max(3rem,16dvh)] shrink-0 flex-wrap items-center gap-1.5 overflow-y-auto p-0.5">
      {topic && (
        <FilterChip label={'Topic · ' + topic.label} remove={() => setActiveUserTag(null)} />
      )}
      {filters.map(({ card, kind, label }) => (
        <FilterChip key={card + kind} label={label} remove={() => clearFilters([card], { kind })} />
      ))}
      {children}
      {filters.length + Number(!!topic) > 1 && (
        <button
          type="button"
          className="min-h-8 px-2 text-sm font-medium text-accent hover:underline pointer-coarse:min-h-11"
          onClick={() =>
            clearFilters(
              selected.map((card) => card.value),
              { keepViews: layout === 'cards' }
            )
          }>
          Clear filters
        </button>
      )}
    </div>
  )
}

export function EmptyStories({ source }: { source?: string }) {
  const { selected, topicSources, filters } = useDashboardFeed()
  const { clearFilters: clear, setActiveUserTag } = useUserPreferences()
  const applicable = filters.filter((filter) => !source || filter.card === source)
  const rising = applicable.find((filter) => filter.kind === 'rising')
  const filtered = applicable.length || topicSources.some((card) => !source || card === source)
  function reset() {
    if (rising) return clear([rising.card], { kind: 'rising' })
    if (!source) return clear(selected.map((card) => card.value))
    // Relax the local override before changing the dashboard for every other source.
    if (applicable.some((filter) => filter.kind === 'language'))
      return clear([source], { kind: 'language' })
    if (applicable.some((filter) => filter.kind === 'view'))
      return clear([source], { kind: 'view' })
    setActiveUserTag(null)
  }
  return (
    <div className="m-auto p-4 text-center text-sm leading-6 text-text-secondary" role="status">
      <p>{filtered ? 'No stories match these filters.' : 'No stories in this feed yet.'}</p>
      {filtered ? (
        <button
          type="button"
          className="min-h-11 font-medium text-accent hover:underline"
          onClick={reset}>
          {rising
            ? rising.card === 'github'
              ? 'Show all rising projects'
              : 'Show all rising stories'
            : 'Clear filters'}
        </button>
      ) : (
        <a
          href="#/settings/sources"
          className="inline-block py-2 font-medium text-accent hover:underline">
          Manage sources
        </a>
      )}
    </div>
  )
}
