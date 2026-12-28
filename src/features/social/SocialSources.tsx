import { useState } from 'react'
import { FiX } from 'react-icons/fi'
import { projectSources, techSources } from './feeds'
import { useWatchlist } from './queries'

export function SocialSources({ tech }: { tech: boolean }): React.JSX.Element {
  const { feeds, tags } = tech ? techSources : projectSources
  const { profiles, remove, add } = useWatchlist()
  const [input, setInput] = useState('')
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')
  return (
    <div className="app-scrollbar grid max-h-[40vh] shrink-0 gap-3 overflow-y-auto rounded-lg border border-card-border bg-card-header-bg p-3 text-[13px] md:grid-cols-2 md:gap-6">
      <section>
        <h2 className="mb-2 text-base font-semibold tracking-tight">Public feeds</h2>
        <p className="mt-1">
          <span className="mr-2 font-medium">Bluesky</span>
          {feeds.map(({ label }) => label).join(tech ? ', ' : ' and ')}
        </p>
        <p>
          <span className="mr-2 font-medium">Mastodon</span>
          {tags.map((t) => '#' + t).join(' ')} on mastodon.social
        </p>
        <p className="mt-2 text-text-secondary">
          {tech
            ? 'Highlights balances recency and interactions across authors. Threads posts are filtered locally by tech terms.'
            : 'Rising counts each account once per repo. Recent posts and mentions on multiple networks rank higher. Repos with fewer than 1,000 verified stars get a 25% boost.'}{' '}
          The tab samples these feeds every 15 minutes while active.
        </p>
      </section>
      <section>
        <h2 className="mb-2 text-base font-semibold tracking-tight">Threads profiles</h2>
        <p className="mt-1 text-text-secondary">
          Upstream sends the handle to mastodon.social to find public posts, then checks that
          profile by ID. Your list stays in this browser.
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {profiles.map(({ handle }) => (
            <button
              key={handle}
              type="button"
              aria-label={'Remove @' + handle}
              onClick={() => remove(handle)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-card-border bg-card-bg px-2 py-1">
              @{handle}
              <FiX />
            </button>
          ))}
        </div>
        <form
          className="mt-2 flex flex-wrap gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            setError('')
            setChecking(true)
            try {
              await add(input)
              setInput('')
            } catch (e) {
              setError(e instanceof Error ? e.message : 'Could not add this profile.')
            } finally {
              setChecking(false)
            }
          }}>
          <input
            aria-label="Threads username"
            placeholder="@username"
            value={input}
            disabled={checking}
            onChange={(e) => {
              setInput(e.target.value)
              setError('')
            }}
            className="min-h-11 min-w-0 flex-1 rounded-md border border-card-border bg-card-bg px-2 py-1"
          />
          <button
            type="submit"
            disabled={checking || !input.trim()}
            className="min-h-11 cursor-pointer rounded-md bg-chip-active-bg px-3 py-1 font-medium text-chip-active-fg disabled:opacity-60">
            {checking ? 'Checking…' : 'Add profile'}
          </button>
        </form>
        {error && (
          <p role="alert" className="mt-1">
            {error}
          </p>
        )}
      </section>
    </div>
  )
}
