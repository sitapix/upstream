import { useRef, useState } from 'react'
import { FiArrowRight, FiChevronDown, FiChevronUp } from 'react-icons/fi'
import { SUPPORTED_CARDS } from 'src/config/supportedCards'
import { useUserPreferences } from 'src/stores/preferences'
import { createPresets } from '../../presets'

const presets = createPresets(SUPPORTED_CARDS)

const sourceDetails: Record<string, string> = {
  hackernews: 'Stories and discussions',
  github: 'Trending repositories',
  kickstarter: 'Technology campaigns',
  producthunt: 'Product launches',
  devto: 'Developer tutorials',
  medium: 'Articles and essays',
  hashnode: 'Developer blogs',
  hackernoon: 'Technology news',
  lobsters: 'Programming discussions',
  conferences: 'Developer conferences',
  freecodecamp: 'Programming tutorials',
  ai: 'Stories from your sources',
  'company-blogs': 'Company blog',
  newsletters: 'Newsletter',
}

type ScrollEdge = 'start' | 'end' | null

function scrollEdge({ scrollTop, scrollHeight, clientHeight }: HTMLDivElement): ScrollEdge {
  if (scrollTop <= 1) return 'start'
  if (scrollTop + clientHeight >= scrollHeight - 1) return 'end'
  return null
}

export function HelloTab(): React.JSX.Element {
  const { occupation, completeOnboarding } = useUserPreferences()
  const [focus, setFocus] = useState(
    () => presets.find((role) => role.value === occupation) ?? presets[0]
  )
  const [exclusions, setExclusions] = useState<Record<string, string[]>>({})
  const excluded = exclusions[focus.value] ?? []
  const selected = focus.sources.filter(({ value }) => !excluded.includes(value))
  const sourceList = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState<ScrollEdge>('start')

  function scrollSources(direction: number) {
    const list = sourceList.current
    if (list) list.scrollBy({ top: direction * list.clientHeight })
  }

  function selectSource(name: string, checked: boolean): void {
    setExclusions((current) => {
      const names = current[focus.value] ?? []
      return {
        ...current,
        [focus.value]: checked ? names.filter((value) => value !== name) : [...names, name],
      }
    })
  }

  function openDashboard() {
    completeOnboarding(
      focus,
      selected.map(({ value }, id) => ({ name: value, id, type: 'supported' }))
    )
  }

  return (
    <div className="wrap">
      <div className="setup-grid">
        <div className="hero__text">
          <h1>Set up your new tab</h1>
          <p className="hero__lead">Choose a focus to see suggested sources.</p>
          <div role="group" aria-label="Developer focus" className="focus-grid">
            {presets.map((role) => (
              <button
                type="button"
                key={role.value}
                aria-pressed={focus === role}
                onClick={() => setFocus(role)}>
                <role.icon aria-hidden="true" />
                {role.title}
              </button>
            ))}
          </div>
        </div>
        <div className="hero__media">
          <div className="source-picker" role="group" aria-labelledby="setup-sources">
            <div className="source-picker-head">
              <span id="setup-sources">Your sources</span>
              {focus.sources.length > 5 && (
                <div className="source-pager">
                  <button
                    type="button"
                    className="icon-control"
                    aria-label="Previous sources"
                    disabled={edge === 'start'}
                    onClick={() => scrollSources(-1)}>
                    <FiChevronUp />
                  </button>
                  <button
                    type="button"
                    className="icon-control"
                    aria-label="Next sources"
                    disabled={edge === 'end'}
                    onClick={() => scrollSources(1)}>
                    <FiChevronDown />
                  </button>
                </div>
              )}
              <span role="status">
                {selected.length ? selected.length + ' selected' : 'Select at least one'}
              </span>
            </div>
            <div
              className="setup-sources app-scrollbar"
              ref={sourceList}
              onScroll={(event) => setEdge(scrollEdge(event.currentTarget))}>
              {focus.sources.map((source, id) => {
                const name = source.value
                return (
                  <label key={`${id}-${name}`} className="setup-source">
                    <span className="setup-icon" data-source={name} aria-hidden="true">
                      {source.icon}
                    </span>
                    <span className="grow">
                      {source.label}
                      <span className="source-description">
                        {source.subtitle ??
                          sourceDetails[name] ??
                          (source.category && sourceDetails[source.category])}
                      </span>
                    </span>
                    <input
                      className="source-check"
                      type="checkbox"
                      checked={!excluded.includes(name)}
                      onChange={(event) => selectSource(name, event.target.checked)}
                    />
                  </label>
                )
              })}
            </div>
            <div className="setup-topics">
              <span>Topics</span>
              <div className="topic-preview">
                {presets.map((role) => (
                  <p key={role.value} aria-hidden={role !== focus}>
                    {role.summary}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
        <button
          type="button"
          className="setup-submit"
          disabled={!selected.length}
          onClick={openDashboard}>
          Open dashboard <FiArrowRight aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
