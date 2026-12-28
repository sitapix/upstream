// Modified by the Upstream project from Hackertab (Apache-2.0).
import type { ReactNode } from 'react'

type ToggleProps = {
  title: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export function SettingsToggle({ title, checked, onChange }: ToggleProps) {
  return (
    <label className="flex min-h-15 cursor-pointer items-center justify-between gap-3 border-b border-card-divider py-2 text-base last:border-0">
      {title}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className="settings-switch"
        onClick={() => onChange(!checked)}
      />
    </label>
  )
}

type SettingsChoicesProps<T extends string | number> = {
  title: string
  hint?: string
  value: T
  options: readonly { value: T; label: string; icon?: ReactNode }[]
  onChange: (value: T) => void
}

export function SettingsChoices<T extends string | number>({
  title,
  value,
  options,
  onChange,
  hint,
}: SettingsChoicesProps<T>) {
  return (
    <div className="flex flex-col items-start justify-between gap-2 border-b border-card-divider py-3 last:border-0 @lg:flex-row @lg:items-center">
      <div className="text-base">
        {title}
        {hint && <p className="mt-0.5 text-xs text-text-secondary">{hint}</p>}
      </div>
      <div
        role="radiogroup"
        aria-label={title}
        className="segments inline-flex w-full flex-wrap @lg:w-auto @lg:min-w-68">
        {options.map((option) => (
          <label
            key={option.value}
            className="min-w-11 grow cursor-pointer select-none gap-1.5 px-2 text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
            <input
              className="sr-only"
              type="radio"
              name={title}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.icon}
            {option.label}
          </label>
        ))}
      </div>
    </div>
  )
}
