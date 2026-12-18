import type { ReactNode } from 'react'

type ToggleProps = {
  title: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export function SettingsToggle({ title, checked, onChange }: ToggleProps) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-2 border-b border-card-divider py-3 font-medium text-text-primary">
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
    <div className="flex flex-col items-start justify-between border-b border-card-divider py-3 md:flex-row md:items-center">
      <div className="mr-2 font-medium text-text-primary md:w-[35%] lg:w-64">{title}</div>
      <div className="mt-1.5 w-full min-w-0 md:mt-0 md:flex md:flex-1 md:flex-col md:items-end">
        <div
          role="radiogroup"
          aria-label={title}
          className="segments inline-flex max-w-full flex-wrap">
          {options.map((option) => (
            <label
              key={option.value}
              className="min-w-11 grow cursor-pointer select-none gap-1.5 px-3 text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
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
        {hint && <p className="mt-2 text-sm text-text-secondary">{hint}</p>}
      </div>
    </div>
  )
}
