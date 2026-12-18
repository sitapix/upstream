import { useEffect, useRef, useState } from 'react'
import { FiFilter, FiRefreshCw, FiSliders } from 'react-icons/fi'
import { classes } from 'src/utils/classes'
import { type Network, networks, rankProjects, smallRepo } from './model'
import { NetworkIcon } from './PostDetails'
import { ProjectList } from './ProjectList'
import { useSocialFeeds } from './queries'
import { SocialSources } from './SocialSources'
import { rankTechPosts } from './tech'
import { TechTimeline } from './TechTimeline'

const control =
  'pressable inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-card-border bg-card-bg px-2 text-sm text-text-primary enabled:hover:bg-button-bg sm:px-3 md:min-h-9'
const active = 'border-accent/40! bg-accent/10! text-accent! font-medium'

const postSorts = ['Highlights', 'Latest', 'Most active']
const projectSorts = ['Rising', 'Latest', 'Most accounts']
const views = [
  { name: 'Tech posts', href: '#/social', tech: true },
  { name: 'Projects', href: '#/social?view=projects', tech: false },
]

function feedStatus(busy: boolean, updated: number): string {
  if (busy) return 'Checking feeds…'
  if (!updated) return 'Waiting for feeds'
  return (
    'Updated ' + new Date(updated).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  )
}

type NetworkFilterProps = {
  value?: Network
  onChange: (network?: Network) => void
}

function NetworkFilter({ value, onChange }: NetworkFilterProps): React.JSX.Element {
  return (
    <div
      role="group"
      aria-label="Social networks"
      className="flex w-full justify-between gap-1 overflow-x-auto max-[360px]:[&_svg]:hidden sm:justify-start lg:w-auto">
      {[undefined, ...networks].map((name) => (
        <button
          type="button"
          key={name || 'All'}
          aria-label={name || 'All'}
          aria-pressed={value === name}
          onClick={() => onChange(name)}
          className={classes(
            'pressable flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-md border px-1.5 text-[13px] font-medium sm:gap-2 sm:px-3 sm:text-sm md:min-h-9',
            value === name ? active : 'border-transparent hover:bg-button-bg'
          )}>
          {name && <NetworkIcon name={name} />}
          {name || 'All'}
        </button>
      ))}
    </div>
  )
}

export default function SocialDiscovery({ tech }: { tech: boolean }): React.JSX.Element {
  const [search, setSearch] = useState('')
  const [postSort, setPostSort] = useState(postSorts[0])
  const [selection, select] = useState<string>()
  const { posts, timeline, info, busy, checkingStars, updated, failed, starError, refresh } =
    useSocialFeeds(tech, selection)
  const [sources, setSources] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [network, setNetwork] = useState<Network>()
  const [days, setDays] = useState(30)
  const [projectSort, setProjectSort] = useState(projectSorts[0])
  const [small, setSmall] = useState(false)
  const [multiple, setMultiple] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    select(undefined)
    list.current?.scrollTo(0, 0)
  }, [network, days, projectSort, small, multiple, tech])
  const now = Date.now()
  const results = tech ? rankTechPosts(timeline, now, days, network, postSort, search) : []
  const ranked = tech ? [] : rankProjects(posts, now, days, network, info)
  const projects = ranked.filter(
    (p) => (!small || smallRepo(info[p.key])) && (!multiple || p.authors >= 2)
  )
  if (projectSort === 'Latest') projects.sort((a, b) => b.latest - a.latest)
  if (projectSort === 'Most accounts')
    projects.sort((a, b) => b.authors - a.authors || b.latest - a.latest)
  const sortOptions = tech ? postSorts : projectSorts
  const changeSort = tech ? setPostSort : setProjectSort
  const selectedSort = tech ? postSort : projectSort
  const projectFilters = tech
    ? []
    : [
        { label: 'Under 1,000 stars', checked: small, change: setSmall },
        { label: '2+ accounts', checked: multiple, change: setMultiple },
      ]
  const count = tech ? results.length : projects.length
  const noun = tech ? 'post' : 'project'
  const filterSummary = [
    network,
    ...projectFilters.map(({ checked, label }) => checked && label),
    days !== 30 && (days === 1 ? '24 hours' : days + ' days'),
    selectedSort !== sortOptions[0] && selectedSort,
  ]
    .filter(Boolean)
    .join(', ')

  function emptyMessage(): string {
    const unavailable = 'No posts available. Try refreshing the feeds.'
    if (tech) {
      if (busy) return 'Looking for tech posts…'
      if (search.trim()) return 'No matching posts. Try another search.'
      if (failed.length && !timeline.length) return unavailable
      if (network === 'Threads')
        return 'No tech posts found. Add a Threads profile in Sources or try a longer window.'
      return 'No posts found. Try another network or time window.'
    }
    if (busy || (small && checkingStars)) return 'Looking for GitHub links…'
    if (failed.length && !posts.length) return unavailable
    if (small || multiple)
      return 'No matches. Try turning off a filter or widening the time window.'
    if (network === 'Threads')
      return 'No GitHub links in these federated posts. Add Threads profiles in Sources or try a longer window.'
    return 'No project links found. Try a different network or time window.'
  }

  return (
    <main
      aria-label="Social discovery"
      className="mx-[var(--page-gutter)] flex h-full min-h-0 flex-col gap-3 overflow-y-auto py-3 md:py-4">
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <h1 className="page-title mr-auto md:mr-4">Social discovery</h1>
        <div className="order-last flex w-full items-center gap-2 md:order-none md:mr-auto md:w-auto">
          <nav aria-label="Discovery views" className="segments flex flex-1">
            {views.map((view) => (
              <a
                key={view.href}
                href={view.href}
                aria-current={tech === view.tech ? 'page' : undefined}
                className="flex-1 whitespace-nowrap px-2 text-sm font-medium sm:px-4">
                {view.name}
              </a>
            ))}
          </nav>
          <button
            type="button"
            className={classes(
              control,
              'self-stretch md:hidden',
              (filtersOpen || !!filterSummary) && active
            )}
            aria-expanded={filtersOpen}
            aria-controls="social-filters"
            onClick={() => setFiltersOpen(!filtersOpen)}>
            <FiFilter aria-hidden="true" />
            Filters
          </button>
        </div>
        <span role="status" className="hidden text-xs text-text-secondary lg:inline">
          {feedStatus(busy, updated)}
        </span>
        <button
          type="button"
          aria-label="Refresh feeds"
          onClick={refresh}
          disabled={busy}
          className="icon-control disabled:opacity-60">
          <FiRefreshCw className={busy ? 'animate-spin' : ''} />
        </button>
        <button
          type="button"
          className={classes(control, sources && active, 'max-sm:size-11')}
          aria-label="Sources"
          title="Sources"
          aria-expanded={sources}
          onClick={() => setSources(!sources)}>
          <FiSliders className="shrink-0" />
          <span className="hidden sm:inline">Sources</span>
        </button>
      </div>
      {sources && <SocialSources tech={tech} />}
      <div
        className={classes(
          'shrink-0 flex-wrap items-center gap-2',
          tech || filtersOpen ? 'flex' : 'hidden md:flex'
        )}>
        {tech && (
          <input
            type="search"
            aria-label="Search tech posts"
            placeholder="Search posts…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="min-h-11 w-full min-w-0 rounded-md border border-card-border bg-card-bg px-3 text-base placeholder:text-text-secondary md:order-1 md:min-h-9 md:text-sm md:max-lg:flex-1 lg:ml-auto lg:w-56"
          />
        )}
        <div
          id="social-filters"
          className={classes(filtersOpen ? 'contents' : 'hidden', 'md:contents')}>
          <NetworkFilter value={network} onChange={setNetwork} />
          <div
            className={classes(
              'grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto md:order-2',
              !tech && 'lg:ml-auto'
            )}>
            {projectFilters.map(({ label, checked, change }) => (
              <button
                key={label}
                className={classes(control, checked && active)}
                type="button"
                aria-pressed={checked}
                onClick={() => change(!checked)}>
                {label}
              </button>
            ))}
            <select
              className={control}
              aria-label="Time window"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}>
              <option value={1}>24 hours</option>
              <option value={7}>7 days</option>
              <option value={30}>30 days</option>
            </select>
            <select
              className={control}
              aria-label={tech ? 'Sort posts' : 'Sort projects'}
              value={selectedSort}
              onChange={(event) => changeSort(event.target.value)}>
              {sortOptions.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
        {!filtersOpen && filterSummary && (
          <span className="order-last ml-auto md:hidden">{filterSummary}</span>
        )}
        <strong className="text-text-primary">
          {count} {noun}
          {count === 1 ? '' : 's'}
        </strong>
        {network === 'Threads' &&
          (tech
            ? 'Public posts from tracked profiles'
            : 'Public posts from tracked profiles and tags')}
        {!tech && (
          <>
            {checkingStars && ' Checking stars…'}
            {!checkingStars && small && (
              <span>
                Star counts available for {ranked.filter((p) => info[p.key]).length} of{' '}
                {ranked.length} projects.
              </span>
            )}
            {starError && <span role="status">Some GitHub star counts are unavailable.</span>}
          </>
        )}
        {failed.length > 0 && (
          <span role="status">Couldn’t refresh {failed.join(', ')}. Cached posts may appear.</span>
        )}
      </div>
      {tech ? (
        <TechTimeline
          key={JSON.stringify([network, days, postSort, search])}
          posts={results}
          empty={emptyMessage()}
        />
      ) : (
        <ProjectList
          ref={list}
          projects={projects}
          info={info}
          selection={selection}
          onSelect={select}
          empty={emptyMessage()}
        />
      )}
    </main>
  )
}
