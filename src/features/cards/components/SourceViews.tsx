import type { ReactNode } from 'react'

type SourceViewsProps<T extends string> = {
  label: string
  options: readonly T[]
  labels: Record<T, string>
  descriptions: Record<T, string>
  value: T
  onSelect: (value: T) => void
  children?: ReactNode
}

export function SourceViews<T extends string>({
  label,
  options,
  labels,
  descriptions,
  value,
  onSelect,
  children,
}: SourceViewsProps<T>) {
  return (
    <div className="source-options shrink-0 px-3 pb-2">
      <div role="group" aria-label={label} className="segments flex flex-wrap items-center">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            title={descriptions[option]}
            aria-pressed={option === value}
            className="grow whitespace-nowrap px-1 font-medium focus-visible:-outline-offset-2"
            onClick={() => onSelect(option)}
          >
            {labels[option]}
          </button>
        ))}
      </div>
      {children}
    </div>
  )
}

type RisingFilterProps = {
  unit: string
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}

export function RisingFilter({ unit, label, checked, onChange }: RisingFilterProps) {
  return (
    <div className="flex min-h-10 flex-wrap items-center justify-between gap-1 px-2 text-[13px] text-text-secondary">
      <span>{unit} per hour</span>
      <label className="flex cursor-pointer items-center gap-1.5 text-text-primary">
        <input
          type="checkbox"
          className="cursor-pointer accent-primary"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        {label}
      </label>
    </div>
  )
}
