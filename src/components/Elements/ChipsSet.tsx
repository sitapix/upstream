// Modified by the Upstream project from Hackertab (Apache-2.0).
import { FiCheck } from 'react-icons/fi'
import { IoIosClose } from 'react-icons/io'
import type { Option } from 'src/types'
import { classes } from 'src/utils/classes'

type ChipsSetProps = {
  options: Option[]
  selected: ReadonlySet<string>
  sources?: boolean
} & (
  | { onChange: (option: Option, active: boolean) => void; onRemove?: (option: Option) => void }
  | { onChange?: never; onRemove: (option: Option) => void }
)

function chipColors(active: boolean, selectable: boolean): string {
  if (!active) return 'border-transparent bg-chip-bg text-chip-fg'
  if (selectable) return 'border-accent/45 bg-accent/10 text-text-primary'
  return 'border-transparent bg-chip-active-bg text-chip-active-fg'
}

export const ChipsSet = ({ options, selected, onChange, onRemove, sources }: ChipsSetProps) => (
  <div
    className={classes(
      'gap-2',
      sources
        ? 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,12.5rem),1fr))]'
        : 'flex flex-wrap'
    )}>
    {options.map((option) => {
      const active = selected.has(option.value)
      return (
        <div
          key={option.value}
          className={classes(
            'pressable flex min-w-0 max-w-full items-stretch rounded-md border font-medium hover:border-accent/60',
            chipColors(active, !!onChange)
          )}>
          {onChange && (
            <button
              type="button"
              className={classes(
                'flex min-h-11 min-w-0 flex-1 cursor-pointer items-center rounded-md py-1.5 text-left text-sm leading-snug wrap-anywhere',
                sources ? 'gap-1.5 px-2' : 'gap-2 px-3 md:min-h-9',
                onRemove && 'pr-0'
              )}
              id={option.feedUrl ? 'feed-' + option.value : undefined}
              title={option.feedUrl}
              aria-pressed={active}
              onClick={() => onChange(option, !active)}>
              {option.icon && (
                <span
                  aria-hidden="true"
                  className="inline-flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 text-tag-bg [&>*]:size-4 [&_.text-source-icon]:text-tag-bg">
                  {option.icon}
                </span>
              )}
              <span className="min-w-0">
                {option.label}
                {option.feedUrl && (
                  <span className="block truncate text-xs font-normal text-text-secondary">
                    {option.feedUrl.replace(/^https:\/\//, '')}
                  </span>
                )}
              </span>
              {sources && (
                <FiCheck
                  aria-hidden="true"
                  className={classes('ml-auto size-4 shrink-0 text-accent', !active && 'invisible')}
                  strokeWidth={2.5}
                />
              )}
            </button>
          )}
          {onRemove && (
            <button
              type="button"
              aria-label={`Remove ${option.label}`}
              title={`Remove ${option.label}`}
              className={classes(
                'inline-flex min-w-11 cursor-pointer items-center justify-center gap-2 py-1.5 pr-3 text-sm transition-colors hover:bg-black/10',
                onChange ? 'rounded-r-md pl-2' : 'min-h-11 rounded-md pl-3 md:min-h-9'
              )}
              onClick={() => onRemove(option)}>
              {!onChange && option.label}
              <IoIosClose className="size-5 shrink-0" />
            </button>
          )}
        </div>
      )
    })}
  </div>
)
