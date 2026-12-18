import { useMemo, useState } from 'react'
import { AiFillMobile } from 'react-icons/ai'
import { BsFillGearFill, BsFillShieldLockFill } from 'react-icons/bs'
import { FaDatabase, FaPaintBrush, FaRobot, FaServer } from 'react-icons/fa'
import { IoMdSearch } from 'react-icons/io'
import { RiDeviceFill } from 'react-icons/ri'
import { SiBnbchain } from 'react-icons/si'
import { ChipsSet } from 'src/components/Elements'
import { SettingsContentLayout } from 'src/components/Layout/SettingsContentLayout'
import { type Tag, topics } from 'src/config/topics'
import { useUserPreferences } from 'src/stores/preferences'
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

function categoryOf(tag: Tag): string {
  return tag.category || 'Other'
}

export default function TopicSettings() {
  const { userSelectedTags, occupation, followTag, unfollowTag } = useUserPreferences()

  const selected = new Set(userSelectedTags.map((tag) => tag.value))
  const [searchKeyword, setSearchKeyword] = useState('')
  const query = searchKeyword.trim().toLowerCase()
  const groupedTags = useMemo(() => {
    const matches = topics.filter(
      (tag) =>
        tag.label.toLowerCase().includes(query) || categoryOf(tag).toLowerCase().includes(query)
    )
    return groupOptions(matches, categoryOf)
  }, [query])

  const [expandedCategories, setExpandedCategories] = useState<string[]>(
    occupation && groupedTags[occupation] ? [occupation] : ['backend', 'frontend']
  )
  const [collapsedResults, setCollapsedResults] = useState<string[]>([])

  return (
    <SettingsContentLayout
      title="Your topics"
      description="Topics filter or prioritize posts on GitHub, DevTo, Medium, Hashnode, FreeCodeCamp and Upcoming events.">
      {userSelectedTags.length > 0 && (
        <>
          <ChipsSet options={userSelectedTags} selected={selected} onRemove={unfollowTag} />
          <hr />
          <h2 className="text-xl font-semibold tracking-tight">Browse topics</h2>
        </>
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
          className="h-10 w-full min-w-0 rounded-full border border-card-border bg-card-bg pl-11 pr-4 text-[15px] text-text-primary placeholder:text-text-secondary hover:border-text-secondary/50 focus-visible:border-accent focus-visible:outline-accent"
          value={searchKeyword}
          onChange={(event) => {
            setSearchKeyword(event.target.value)
            setCollapsedResults([])
          }}
        />
      </div>
      <div className="mt-3 flex flex-col gap-6">
        {Object.keys(groupedTags).length === 0 ? (
          <p role="status" className="p-4 text-center text-text-secondary">
            No matching topics.
          </p>
        ) : (
          Object.entries(groupedTags).map(([category, options]) => {
            const expanded = query
              ? !collapsedResults.includes(category)
              : expandedCategories.includes(category)
            const setCategories = query ? setCollapsedResults : setExpandedCategories
            return (
              <div key={category}>
                <CategoryButton
                  label={category}
                  icon={CATEGORY_TO_ICON[category.toLowerCase()]}
                  expanded={expanded}
                  onToggle={() => setCategories((current) => toggleCategory(current, category))}
                />

                {expanded && (
                  <ChipsSet
                    className="mt-3"
                    options={options}
                    selected={selected}
                    onChange={(tag, active) => (active ? followTag(tag) : unfollowTag(tag))}
                  />
                )}
              </div>
            )
          })
        )}
      </div>
    </SettingsContentLayout>
  )
}
