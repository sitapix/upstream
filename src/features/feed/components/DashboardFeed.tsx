import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { FiArrowUp } from 'react-icons/fi'
import { Modal } from 'src/components/Elements/Modal/Modal'
import { useUserPreferences } from 'src/stores/preferences'
import { useVisits } from 'src/stores/visits'
import type { FeedItemData } from 'src/types'
import { dashboardSnapshot, type DashboardSnapshot } from '../api/arrivals'
import { dashboardFilters } from '../api/filters'
import { useSources } from '../api/getFeed'
import { combinedFeed } from '../api/merge'
import { FeedItem } from './FeedItem'

function useDashboardData() {
  const latest = useSources()
  const preferences = useUserPreferences()
  const { history, remember } = useVisits()
  const previous = useRef<DashboardSnapshot | null>(null)
  const { arrivals, sources, snapshot } = dashboardSnapshot(
    latest.selected,
    latest.sources,
    history,
    previous.current
  )
  useLayoutEffect(() => {
    previous.current = snapshot
  })
  useEffect(() => {
    if (arrivals.initialize.length) remember(arrivals.initialize)
  }, [arrivals.initialize, remember])

  return {
    ...latest,
    ...dashboardFilters(latest.selected, preferences),
    ...combinedFeed(latest.selected, sources),
    sources,
    arrivals,
  }
}

const DashboardContext = createContext<ReturnType<typeof useDashboardData> | null>(null)

export function DashboardFeed({ children }: { children: React.ReactNode }) {
  const value = useDashboardData()
  return <DashboardContext value={value}>{children}</DashboardContext>
}

export function useDashboardFeed() {
  const feed = useContext(DashboardContext)
  if (!feed) throw new Error('Dashboard feed is missing')
  return feed
}

export function NewStories() {
  const { arrivals } = useDashboardFeed()
  const [stories, setStories] = useState<FeedItemData[]>([])
  const count = arrivals.items.length
  const label = count === 1 ? '1 new story' : count + ' new stories'
  const [limit, setLimit] = useState(20)
  return (
    <>
      <span role="status" className="sr-only">
        {count ? label + ' since your last visit' : ''}
      </span>
      {count > 0 && (
        <button
          type="button"
          className="new-stories pressable"
          aria-haspopup="dialog"
          aria-label={'Show ' + label + ' since your last visit'}
          title="New since your last visit"
          onClick={() => {
            setLimit(20)
            setStories(arrivals.items)
            useVisits.getState().remember(arrivals.pending)
          }}>
          <FiArrowUp aria-hidden="true" />
          Show {label}
        </button>
      )}
      {stories.length > 0 && (
        <Modal
          wide
          showModal
          header={{ title: 'New since your last visit' }}
          onClose={() => {
            setStories([])
            document
              .querySelector<HTMLElement>('.new-stories, .reading-tools button')
              ?.focus({ preventScroll: true })
          }}>
          <p className="mb-4 text-sm text-text-secondary">
            {stories.length === 1 ? '1 new story' : stories.length + ' new stories'} from your
            feeds. Open a story to mark it read.
          </p>
          <div className="new-stories-list app-scrollbar">
            {stories.slice(0, limit).map((item) => (
              <FeedItem key={item.url} item={item} />
            ))}
            {limit < stories.length && (
              <button
                className="min-h-11 w-full font-medium text-accent"
                onClick={() => setLimit(limit + 20)}>
                Show more stories
              </button>
            )}
          </div>
          <form method="dialog" className="mt-4 flex justify-end">
            <button className="min-h-11 rounded-md bg-primary px-4 text-sm font-semibold text-white">
              Back to dashboard
            </button>
          </form>
        </Modal>
      )}
    </>
  )
}
