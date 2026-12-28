import type { ReactNode } from 'react'
import { BsChevronDown } from 'react-icons/bs'
import type { Option } from 'src/types'

export function groupOptions<T extends Option>(
  options: T[],
  categoryOf: (option: T) => string
): Record<string, T[]> {
  const groups: Record<string, T[]> = {}
  for (const option of options) {
    const category = categoryOf(option)
    const group = (groups[category] ??= [])
    group.push(option)
  }
  for (const group of Object.values(groups)) group.sort((a, b) => a.label.localeCompare(b.label))
  return groups
}

export function toggleCategory(categories: string[], category: string): string[] {
  return categories.includes(category)
    ? categories.filter((value) => value !== category)
    : [...categories, category]
}

type CategoryButtonProps = {
  label: string
  icon: ReactNode
  expanded: boolean
  controls?: string
  count?: string
  onToggle: () => void
}

export function CategoryButton({
  label,
  icon,
  expanded,
  controls,
  count,
  onToggle,
}: CategoryButtonProps): React.JSX.Element {
  return (
    <button
      type="button"
      aria-expanded={expanded}
      aria-controls={controls}
      className="pressable flex min-h-11 cursor-pointer items-center gap-2 rounded-md text-base font-semibold tracking-tight text-text-primary capitalize hover:text-accent aria-expanded:mb-1 [@media(hover:hover)_and_(pointer:fine)]:min-h-9"
      onClick={onToggle}>
      {icon && (
        <span aria-hidden="true" className="inline-flex items-center text-sm text-text-secondary">
          {icon}
        </span>
      )}
      <span>{label}</span>
      {count && (
        <span className="text-xs font-normal tabular-nums text-text-secondary">{count}</span>
      )}
      <BsChevronDown
        className="disclosure-chevron text-xs text-text-secondary"
        aria-hidden="true"
      />
    </button>
  )
}
