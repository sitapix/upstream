// Modified by the Upstream project from Hackertab (Apache-2.0).
import { MenuItem, MenuRadioGroup } from '@szhsin/react-menu'
import { FiChevronDown } from 'react-icons/fi'
import { MENU_ITEM_CLASS, PopupMenu } from 'src/components/Elements/PopupMenu'
import type { Option } from 'src/types'

type SourceViewsProps<T extends string> = {
  label: string
  options: readonly (Option & { value: T; description?: string })[]
  value: T
  onSelect: (value: T) => void
}

export function SourceViews<T extends string>({
  label,
  options,
  value,
  onSelect,
}: SourceViewsProps<T>) {
  const current = options.find((option) => option.value === value) ?? options[0]
  return (
    <PopupMenu
      menuButton={
        <button
          type="button"
          className="source-view pressable inline-flex min-w-0 items-center gap-1 rounded-full bg-button-bg px-2.5 font-medium text-text-secondary hover:bg-button-bg-hover hover:text-text-primary"
          title={current.description || label}
          aria-label={label + ', ' + current.label}>
          <span className="truncate">{current.label}</span>
          <FiChevronDown aria-hidden="true" className="shrink-0" />
        </button>
      }>
      <MenuRadioGroup
        aria-label={label}
        value={current.value}
        onRadioChange={({ value }) => onSelect(value)}>
        {options.map((option) => (
          <MenuItem
            key={option.value}
            type="radio"
            value={option.value}
            className={MENU_ITEM_CLASS}
            title={option.description}>
            {option.icon} {option.label}
          </MenuItem>
        ))}
      </MenuRadioGroup>
    </PopupMenu>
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
