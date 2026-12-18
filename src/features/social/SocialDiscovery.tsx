import { clsx } from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { FiRefreshCw, FiSliders } from 'react-icons/fi'
import { type Network, networks, rankProjects, smallRepo } from './model'
import { NetworkIcon } from './PostDetails'
import { ProjectList } from './ProjectList'
import { useSocialFeeds } from './queries'
import { SocialSources } from './SocialSources'
import { rankTechPosts } from './tech'
import { TechTimeline } from './TechTimeline'

const control =
  'pressable inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-card-border bg-card-bg px-3 text-sm text-text-primary enabled:hover:bg-button-bg md:min-h-9'
const active = '!border-accent/40 !bg-accent/10 text-accent'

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

export default function SocialDiscovery({ tech }: { tech: boolean }) {
  const [search, setSearch] = useState('')
  const [postSort, setPostSort] = useState('Highlights')
  const [selection, select] = useState<string>()
  const { posts, timeline, info, busy, checkingStars, updated, failed, starError, refresh } =
    useSocialFeeds(tech, selection)
  const [sources, setSources] = useState(false)
  const [network, setNetwork] = useState<Network>()
  const [days, setDays] = useState(30)
  const [sort, setSort] = useState('Rising')
  const [small, setSmall] = useState(false)
  const [multiple, setMultiple] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    select(undefined)
    list.current?.scrollTo(0, 0)
  }, [network, days, sort, small, multiple, tech])
  const now = Date.now()
  const results = rankTechPosts(timeline, now, days, network, postSort, search)
  const ranked = rankProjects(posts, now, days, network, info)
  const projects = ranked.filter(
    (p) => (!small || smallRepo(info[p.key])) && (!multiple || p.authors >= 2)
  )
  if (sort === 'Latest') projects.sort((a, b) => b.latest - a.latest)
  if (sort === 'Most accounts')
    projects.sort((a, b) => b.authors - a.authors || b.latest - a.latest)
  const sortOptions = tech ? postSorts : projectSorts
  const changeSort = tech ? setPostSort : setSort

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
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-lg font-semibold tracking-tight sm:mr-4 sm:text-2xl">
          Social discovery
        </h1>
        <nav
          aria-label="Discovery views"
          className="segments order-last flex w-full sm:order-none sm:mr-auto sm:w-auto">
          {views.map((view) => (
            <a
              key={view.href}
              href={view.href}
              aria-current={tech === view.tech ? 'page' : undefined}
              className="flex-1 whitespace-nowrap px-4 text-sm font-medium">
              {view.name}
            </a>
          ))}
        </nav>
        <span role="status" className="hidden text-[13px] text-text-secondary md:inline">
          {feedStatus(busy, updated)}
        </span>
        <button
          type="button"
          aria-label="Refresh feeds"
          onClick={refresh}
          disabled={busy}
          className={control}>
          <FiRefreshCw className={busy ? 'animate-spin' : ''} />
        </button>
        <button
          type="button"
          className={clsx(control, sources && active)}
          aria-expanded={sources}
          onClick={() => setSources(!sources)}>
          <FiSliders />
          Sources
        </button>
      </div>
      {sources && <SocialSources tech={tech} />}
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Social networks"
          className="flex max-w-full gap-1 overflow-x-auto">
          {([undefined, ...networks] as const).map((name) => (
            <button
              type="button"
              key={name || 'All'}
              aria-label={name || 'All'}
              aria-pressed={network === name}
              onClick={() => setNetwork(name)}
              className={clsx(
                'pressable flex min-h-11 shrink-0 items-center gap-1 rounded-md border px-1.5 text-[13px] font-medium md:min-h-9 sm:gap-2 sm:px-3 sm:text-sm',
                network === name ? active : 'border-transparent hover:bg-button-bg'
              )}>
              {name && <NetworkIcon name={name} />}
              {name || 'All'}
            </button>
          ))}
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto lg:ml-auto">
          {tech ? (
            <input
              type="search"
              aria-label="Search tech posts"
              placeholder="Search posts…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="min-h-11 w-full min-w-0 rounded-md border border-card-border bg-card-bg px-3 text-base placeholder:text-text-secondary sm:w-56 sm:text-sm md:min-h-9"
            />
          ) : (
            <>
              <button
                className={clsx(control, small && active)}
                type="button"
                aria-pressed={small}
                onClick={() => setSmall(!small)}>
                Under 1,000 stars
              </button>
              <button
                className={clsx(control, multiple && active)}
                type="button"
                aria-pressed={multiple}
                onClick={() => setMultiple(!multiple)}>
                2+ accounts
              </button>
            </>
          )}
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
            value={tech ? postSort : sort}
            onChange={(event) => changeSort(event.target.value)}>
            {sortOptions.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 px-1 text-[13px] text-text-secondary">
        {tech ? (
          <>
            <strong className="text-text-primary">
              {results.length} {results.length === 1 ? 'post' : 'posts'}
            </strong>
            {network === 'Threads' && 'Public posts from tracked profiles'}
          </>
        ) : (
          <>
            <strong className="text-text-primary">
              {projects.length} {projects.length === 1 ? 'project' : 'projects'}
            </strong>
            {network === 'Threads' && 'Public posts from tracked profiles and tags'}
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
