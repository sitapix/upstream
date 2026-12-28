// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useState } from 'react'
import { AiFillMobile } from 'react-icons/ai'
import { BsFillGearFill, BsFillShieldLockFill } from 'react-icons/bs'
import { FaDatabase, FaPaintBrush, FaRobot, FaServer } from 'react-icons/fa'
import { IoMdSearch } from 'react-icons/io'
import { RiDeviceFill } from 'react-icons/ri'
import { SiBnbchain } from 'react-icons/si'
import { ChipsSet } from 'src/components/Elements'
import { matchingOptions } from 'src/utils/matchingOptions'
import { addTopics, type Tag, topics } from 'src/config/topics'
import { CategoryButton, groupOptions, toggleCategory } from './CategoryButton'

const CATEGORY_TO_ICON: Record<string, React.ReactNode> = {
  frontend: <FaPaintBrush />,
  backend: <BsFillGearFill />,
  fullstack: <RiDeviceFill />,
  mobile: <AiFillMobile />,
  devops: <FaServer />,
  ai: <FaRobot />,
  data: <FaDatabase />,
  security: <BsFillShieldLockFill />,
  blockchain: <SiBnbchain />,
}

const categoryLabels: Record<string, string> = {
  fullstack: 'Web development',
  devops: 'DevOps',
  ai: 'AI & ML',
}

type Props = {
  tags: Tag[]
  focus: string | null
  onChange: (tags: Tag[], follow: boolean) => void
  restoreDraft?: (tags: Tag[]) => void
}

const control =
  'min-h-10 text-sm font-medium text-accent enabled:hover:underline disabled:text-text-secondary disabled:opacity-60'
const previewSize = 6

export function TopicPicker({ tags, focus, onChange, restoreDraft }: Props) {
  const [beforeClear, setBeforeClear] = useState<Tag[] | null>(null)
  const [search, setSearch] = useState('')
  const [related, setRelated] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [expanded, setExpanded] = useState<string[]>(
    focus && !['other', 'fullstack', 'custom'].includes(focus) ? [focus] : []
  )
  const [collapsedResults, setCollapsedResults] = useState<string[]>([])
  const query = search.trim().toLowerCase()
  const selected = new Set(tags.map((tag) => tag.value))
  const { exact, all } = matchingOptions(topics, query, ({ category = 'other' }) =>
    [category, categoryLabels[category]].join(' ')
  )
  // A category search like Backend should still select the whole category.
  const categoryQuery = query.length > 2 && topics.some((tag) => tag.category === query)
  const hasRelated = !categoryQuery && !!exact.length && exact.length < all.length
  const matches = hasRelated && !related ? exact : all
  const add = matches.filter((tag) => !selected.has(tag.value))
  const groups = Object.entries(groupOptions(matches, (tag) => tag.category || 'other'))
  const remove = query ? matches.filter((tag) => selected.has(tag.value)) : tags
  const setCategories = query ? setCollapsedResults : setExpanded

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <span className="text-sm font-medium tabular-nums" role="status">
          {tags.length} selected
        </span>
        <div className="flex gap-4">
          <button
            type="button"
            className={control}
            disabled={!add.length}
            onClick={() => onChange(add, true)}>
            {query ? 'Select matches' : 'Select all'} ({add.length})
          </button>
          <button
            type="button"
            className={control}
            disabled={!remove.length}
            onClick={() => {
              if (restoreDraft) setBeforeClear(tags)
              onChange(remove, false)
              setShowAll(false)
            }}>
            {query ? 'Clear matches' : 'Clear all'} ({remove.length})
          </button>
        </div>
      </div>
      {restoreDraft && beforeClear && (
        <div
          role="status"
          className="flex items-center justify-between rounded-lg bg-card-focus px-3 text-sm">
          Topics removed
          <button
            type="button"
            className={control}
            onClick={() => {
              restoreDraft(addTopics(beforeClear, tags))
              setBeforeClear(null)
            }}>
            Undo
          </button>
        </div>
      )}
      <div className="relative flex items-center">
        <IoMdSearch
          aria-hidden="true"
          className="pointer-events-none absolute left-4 size-5 text-text-secondary"
        />
        <input
          type="search"
          aria-label="Search topics"
          placeholder="Search topics"
          data-initial-focus
          className="h-11 w-full min-w-0 rounded-xl border border-card-border bg-button-bg pl-11 pr-4 text-base text-text-primary placeholder:text-text-secondary hover:border-text-secondary/50 focus-visible:border-accent focus-visible:outline-accent md:h-10 md:text-sm"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setRelated(false)
            setCollapsedResults([])
          }}
        />
      </div>
      {hasRelated && (
        <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-text-secondary">
          <input
            type="checkbox"
            checked={related}
            className="accent-primary"
            onChange={(event) => setRelated(event.target.checked)}
          />
          Include related topics ({all.length - exact.length})
        </label>
      )}
      {!query && tags.length > 0 && (
        <div className="border-b border-card-border pb-3">
          <ChipsSet
            options={showAll ? tags : tags.slice(0, previewSize)}
            selected={selected}
            onRemove={(tag) => onChange([tag], false)}
          />
          {tags.length > previewSize && (
            <button
              type="button"
              className={control}
              aria-expanded={showAll}
              onClick={() => setShowAll(!showAll)}>
              {showAll ? 'Show fewer' : 'Show all ' + tags.length + ' selected topics'}
            </button>
          )}
        </div>
      )}
      <div className="flex flex-col gap-1">
        {!groups.length && (
          <p role="status" className="p-4 text-center text-text-secondary">
            No matching topics.
          </p>
        )}
        {groups.map(([category, options]) => {
          const open = query ? !collapsedResults.includes(category) : expanded.includes(category)
          const count = options.filter((tag) => selected.has(tag.value)).length
          return (
            <div key={category} className={open ? 'pb-2 last:pb-0' : undefined}>
              <CategoryButton
                label={categoryLabels[category] ?? category}
                count={count + ' / ' + options.length}
                icon={CATEGORY_TO_ICON[category]}
                expanded={open}
                onToggle={() => setCategories((current) => toggleCategory(current, category))}
              />
              {open && (
                <ChipsSet
                  options={options}
                  selected={selected}
                  onChange={(tag, active) => onChange([tag], active)}
                />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
