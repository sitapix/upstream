// Modified by the Upstream project from Hackertab (Apache-2.0).
import { MenuHeader, MenuItem, MenuRadioGroup } from '@szhsin/react-menu'
import { LuArrowDownWideNarrow } from 'react-icons/lu'
import { FiChevronDown } from 'react-icons/fi'
import { MdDateRange } from 'react-icons/md'
import { MENU_ITEM_CLASS, PopupMenu } from 'src/components/Elements/PopupMenu'
import type { Option } from 'src/types'

export const NEWEST = { label: 'Newest', value: 'published_at', icon: <MdDateRange /> }

type Choice = Option & { description?: string; short?: string }
type SourceMenuProps = {
  source: string
  kind: 'view' | 'sort'
  options: readonly Choice[]
  value: string
  onSelect: (value: string) => void
}

export function SourceMenu({ source, kind, options, value, onSelect }: SourceMenuProps) {
  const current = options.find((option) => option.value === value) ?? options[0]
  const isSort = kind === 'sort'
  const heading = isSort ? 'Sort ' + source + ' by' : source + ' view'
  const label = heading + ' ' + current.label
  return (
    <PopupMenu
      menuButton={
        <button
          type="button"
          className={'source-' + kind + ' pressable'}
          data-default={(isSort && current.value === 'ranking') || undefined}
          title={current.description ?? label}
          aria-label={label}>
          {isSort && <LuArrowDownWideNarrow className="sort-icon" aria-hidden="true" />}
          <span>{current.short ?? current.label}</span>
          <FiChevronDown aria-hidden="true" className="shrink-0" />
        </button>
      }>
      <MenuHeader className="view-group">{heading}</MenuHeader>
      <MenuRadioGroup
        aria-label={heading}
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
      <span title="Rising always uses the hourly rate" className="inline-flex items-center gap-1.5">
        <LuArrowDownWideNarrow aria-hidden="true" />
        {unit} per hour
      </span>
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
