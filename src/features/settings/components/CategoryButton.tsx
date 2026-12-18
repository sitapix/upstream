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
  onToggle: () => void
}

export function CategoryButton({
  label,
  icon,
  expanded,
  controls,
  onToggle,
}: CategoryButtonProps): React.JSX.Element {
  return (
    <button
      type="button"
      aria-expanded={expanded}
      aria-controls={controls}
      className="pressable rounded-md hover:text-accent mb-1 inline-flex min-h-11 font-medium cursor-pointer items-center gap-2 border-0 bg-transparent text-base capitalize text-text-primary"
      onClick={onToggle}>
      <span className="inline-flex items-center text-base">{icon}</span>
      <span>{label}</span>
      <BsChevronDown className="disclosure-chevron text-xs" aria-hidden="true" />
    </button>
  )
}
