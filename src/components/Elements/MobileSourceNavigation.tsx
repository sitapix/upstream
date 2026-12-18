import { isValidElement, useLayoutEffect, useRef } from 'react'
import { BsRssFill } from 'react-icons/bs'
import type { SupportedCardType } from 'src/types'
import { classes } from 'src/utils/classes'

const shortNames: Record<string, string> = {
  github: 'GitHub',
  handmade: 'Handmade',
  hackaday: 'Hackaday',
  kickstarter: 'Kickstarter',
  terminaltrove: 'Terminal',
}

export type MobileSourceNavigationProps = {
  sources: SupportedCardType[]
  selected: string
  onSelect: (value: string) => void
}

function SourceIcon({ icon, value }: Pick<SupportedCardType, 'icon' | 'value'>): React.JSX.Element {
  if (typeof icon === 'string') {
    return <img src={icon} alt="" className="size-5 shrink-0 object-contain" />
  }
  if (!isValidElement(icon)) return <BsRssFill aria-hidden="true" className="size-5 shrink-0" />
  return (
    <span
      aria-hidden="true"
      data-source={value}
      className="inline-flex size-5 shrink-0 items-center justify-center [&_img]:max-h-full [&_img]:max-w-full [&_img]:object-contain [&_svg]:size-5">
      {icon}
    </span>
  )
}

export function MobileSourceNavigation({
  sources,
  selected,
  onSelect,
}: MobileSourceNavigationProps): React.JSX.Element {
  const activeButton = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    // Each source mounts a new strip. Position it before paint so it never slides in from the start.
    activeButton.current?.scrollIntoView({
      block: 'nearest',
      inline: 'center',
      behavior: 'instant',
    })
  }, [selected])
  return (
    <nav aria-label="Sources" className="scroll-options flex min-w-0 flex-1 bg-card-bg md:hidden">
      {sources.map(({ value, type, icon, label: title }) => {
        const label = title || value
        const isSelected = selected === value
        const compact = sources.length >= 5 && type === 'supported'
        const shortLabel = type === 'supported' ? shortNames[value] : undefined

        return (
          <button
            key={value}
            ref={isSelected ? activeButton : undefined}
            title={label}
            type="button"
            className={classes(
              'pressable inline-flex min-h-11 min-w-11 grow cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 text-sm aria-[pressed=false]:hover:bg-card-focus focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent',
              isSelected
                ? 'bg-button-bg font-semibold text-text-primary max-[380px]:text-[13px]'
                : 'shrink-0 text-text-secondary',
              isSelected && sources.length > 2 && 'shrink-0 max-w-44',
              isSelected &&
                (compact
                  ? 'max-[356px]:[&>:last-child]:hidden min-[356px]:max-[380px]:[&>:first-child]:hidden'
                  : 'max-[380px]:[&>:first-child]:hidden')
            )}
            aria-label={label}
            aria-pressed={isSelected}
            onClick={() => onSelect(value)}>
            <SourceIcon icon={icon} value={value} />
            {(isSelected || sources.length <= 2) && (
              <span className="truncate">{shortLabel || label}</span>
            )}
          </button>
        )
      })}
    </nav>
  )
}
