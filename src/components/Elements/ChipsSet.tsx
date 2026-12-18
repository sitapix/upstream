import clsx from 'clsx'
import { IoIosClose } from 'react-icons/io'
import type { Option } from 'src/types'

type ChipsSetProps = {
  options: Option[]
  selected: ReadonlySet<string>
  className?: string
} & (
  | { onChange: (option: Option, active: boolean) => void; onRemove?: (option: Option) => void }
  | { onChange?: never; onRemove: (option: Option) => void }
)

export const ChipsSet = ({ options, selected, onChange, onRemove, className }: ChipsSetProps) => (
  <div className={clsx('my-1.5 flex flex-wrap gap-3', className)}>
    {options.map((option) => {
      const active = selected.has(option.value)
      return (
        <div
          key={option.value}
          className={clsx(
            'pressable flex max-w-full items-stretch rounded-md border border-transparent font-medium hover:border-accent/60',
            active ? 'bg-chip-active-bg text-chip-active-fg' : 'bg-chip-bg text-chip-fg'
          )}>
          {onChange && (
            <button
              type="button"
              className={clsx(
                'flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium leading-none [overflow-wrap:anywhere] md:min-h-9',
                onRemove && 'pr-0'
              )}
              aria-pressed={active}
              onClick={() => onChange(option, !active)}>
              {option.icon && (
                <span
                  aria-hidden="true"
                  className="inline-flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 text-tag-bg [&>*]:size-4 [&_.text-source-icon]:text-tag-bg">
                  {option.icon}
                </span>
              )}
              {option.label}
            </button>
          )}
          {onRemove && (
            <button
              type="button"
              aria-label={`Remove ${option.label}`}
              title={`Remove ${option.label}`}
              className={clsx(
                'inline-flex min-w-11 cursor-pointer items-center justify-center gap-2 py-1.5 pr-3 text-sm transition-colors hover:bg-black/10',
                onChange ? 'rounded-r-md pl-2' : 'min-h-11 rounded-md pl-3 md:min-h-9'
              )}
              onClick={() => onRemove(option)}>
              {!onChange && option.label}
              <IoIosClose className="size-4" />
            </button>
          )}
        </div>
      )
    })}
  </div>
)
