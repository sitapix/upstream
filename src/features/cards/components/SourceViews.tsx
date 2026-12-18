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
    <div className="@container shrink-0 px-4">
      <div role="group" aria-label={label} className="segments flex flex-wrap items-center">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            title={descriptions[option]}
            aria-pressed={option === value}
            className="grow whitespace-nowrap px-0.5 font-medium focus-visible:-outline-offset-2 @min-[18rem]:px-1"
            onClick={() => onSelect(option)}>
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
    <div className="flex min-h-10 flex-wrap items-center justify-between gap-1 pt-1 text-[13px] text-text-secondary">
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
