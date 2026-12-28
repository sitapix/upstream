import { FocusableItem, MenuHeader } from '@szhsin/react-menu'
import { useState, type ReactNode } from 'react'
import { FiSearch } from 'react-icons/fi'

type Option = { label: string; value: string }
type Props<T extends Option> = {
  items: T[]
  label: string
  children: (visible: T[]) => ReactNode
}

// An exact match or abbreviation should be the default Enter action.
// For example, "Go" should select Golang before Django.
function matchingOptions<T extends Option>(items: T[], term: string) {
  const exact: T[] = []
  const starts: T[] = []
  const contains: T[] = []
  for (const item of items) {
    const name = item.label.toLowerCase()
    const initials = item.label.match(/[A-Z]/g)?.join('').toLowerCase()
    if (name === term || item.value === term || (term.length > 1 && initials === term))
      exact.push(item)
    else if (name.startsWith(term)) starts.push(item)
    else if (name.includes(term)) contains.push(item)
  }
  return [...exact, ...starts, ...contains]
}

// Keep filtering inside the menu so closing it also clears the search text.
export function FilterMenuItems<T extends Option>({ items, label, children }: Props<T>) {
  const [input, setInput] = useState('')
  if (items.length <= 12) return children(items)

  const term = input.trim().toLowerCase()
  const visible = term ? matchingOptions(items, term) : items

  return (
    <>
      <FocusableItem className="menu-filter">
        {({ ref }) => (
          <label className="flex w-full items-center gap-2 rounded-lg bg-card-focus px-2.5 text-text-secondary ring-1 ring-card-divider focus-within:ring-accent">
            <FiSearch className="shrink-0" aria-hidden="true" />
            <input
              ref={ref}
              type="search"
              aria-label={label}
              placeholder={label}
              autoComplete="off"
              spellCheck={false}
              value={input}
              className="min-h-10 min-w-0 flex-1 bg-transparent text-base text-text-primary outline-none! md:text-sm"
              onChange={(event) => {
                setInput(event.target.value)
                event.currentTarget.closest('[role="menu"]')?.scrollTo(0, 0)
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return
                if (event.key === 'Escape' && input) {
                  event.preventDefault()
                  event.stopPropagation()
                  setInput('')
                }
                if (event.key === 'Enter') {
                  event.preventDefault()
                  event.stopPropagation()
                  if (visible.length && term) {
                    event.currentTarget
                      .closest('[role="menu"]')
                      ?.querySelector<HTMLElement>('[data-filter-result]')
                      ?.click()
                  }
                }
              }}
            />
          </label>
        )}
      </FocusableItem>
      {visible.length ? (
        children(visible)
      ) : (
        <MenuHeader>
          <span role="status">No matches</span>
        </MenuHeader>
      )}
    </>
  )
}
