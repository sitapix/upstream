import { useRef, useState } from 'react'
import { FiChevronDown, FiChevronUp } from 'react-icons/fi'
import { matchesText } from 'src/features/search/matches'
import type { SupportedCardType } from 'src/types'

const sourceDetails: Record<string, string> = {
  hackernews: 'Stories and discussions',
  sentry: 'Engineering and reliability',
  apple: 'Apple platforms and tools',
  androidweekly: 'Android development',
  thisweekinreact: 'React and React Native',
  weeklytf: 'Terraform and infrastructure',
  docker: 'Containers and tooling',
  datadog: 'Monitoring and infrastructure',
  cloudflare: 'Networking and security',
  openai: 'AI research and releases',
  github: 'Popular new repositories',
  producthunt: 'Product launches',
  devto: 'Developer tutorials',
  medium: 'Articles and essays',
  hackernoon: 'Technology news',
  lobsters: 'Programming discussions',
  conferences: 'Developer conferences',
  freecodecamp: 'Programming tutorials',
  ai: 'Stories from your sources',
  'company-blogs': 'Company blog',
  newsletters: 'Newsletter',
}

type Props = {
  options: SupportedCardType[]
  selected: string[]
  onChange: (values: string[]) => void
}

export function SourcePicker({ options, selected, onChange }: Props) {
  const [query, setQuery] = useState('')
  const list = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState<'start' | 'end' | null>('start')
  const visible = options.filter((source) =>
    matchesText(query, source.label, source.subtitle, sourceDetails[source.value])
  )
  const paged = options.length > 5
  const canOpen = selected.some((name) => name !== 'ai')

  function scroll(direction: number) {
    if (list.current) list.current.scrollBy({ top: direction * list.current.clientHeight })
  }

  return (
    <div role="group" aria-labelledby="setup-sources">
      <div className="source-picker-head">
        <span id="setup-sources">Your sources</span>
        {paged && (
          <div className="source-pager">
            <button
              type="button"
              className="icon-control"
              aria-label="Previous sources"
              disabled={edge === 'start' || visible.length <= 5}
              onClick={() => scroll(-1)}>
              <FiChevronUp aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-control"
              aria-label="Next sources"
              disabled={edge === 'end' || visible.length <= 5}
              onClick={() => scroll(1)}>
              <FiChevronDown aria-hidden="true" />
            </button>
          </div>
        )}
        <span role="status">{canOpen ? selected.length + ' selected' : 'Choose a feed'}</span>
      </div>
      {paged && (
        <div className="px-[var(--source-padding)] pt-2">
          <input
            type="search"
            aria-label="Find a source"
            placeholder="Find a source"
            className="filter-input w-full"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setEdge('start')
              list.current?.scrollTo({ top: 0, behavior: 'instant' })
            }}
          />
        </div>
      )}
      <div
        className="setup-sources app-scrollbar"
        ref={list}
        onScroll={(event) => {
          const { scrollTop, clientHeight, scrollHeight } = event.currentTarget
          setEdge(
            scrollTop <= 1 ? 'start' : scrollTop + clientHeight >= scrollHeight - 1 ? 'end' : null
          )
        }}>
        {!visible.length && (
          <p role="status" className="p-5 text-center text-sm text-text-secondary">
            No matching sources.
          </p>
        )}
        {visible.map(({ value, icon, label, subtitle, category }) => (
          <label key={value} className="setup-source">
            <span className="setup-icon" data-source={value} aria-hidden="true">
              {icon}
            </span>
            <span className="grow">
              {label}
              <span className="source-description">
                {subtitle ?? sourceDetails[value] ?? (category && sourceDetails[category])}
              </span>
            </span>
            <input
              className="source-check"
              type="checkbox"
              checked={selected.includes(value)}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...selected, value]
                    : selected.filter((name) => name !== value)
                )
              }
            />
          </label>
        ))}
      </div>
    </div>
  )
}
