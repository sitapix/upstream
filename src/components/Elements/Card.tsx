import clsx from 'clsx'
import type { CardPropsType } from 'src/types'

type RootCardProps = CardPropsType & {
  ref?: React.Ref<HTMLDivElement>
  children: React.ReactNode
  titleComponent?: React.ReactNode
  toolbar?: React.ReactNode
  scrollKey?: string
  settingsComponent?: React.ReactNode
}

export function Card({
  ref,
  meta,
  titleComponent,
  toolbar,
  scrollKey,
  settingsComponent,
  className,
  children,
  knob,
  mobileNavigation,
}: RootCardProps) {
  const { icon, label } = meta

  return (
    <div
      ref={ref}
      className={clsx(
        'card-shell flex snap-start flex-col overflow-hidden bg-card-bg md:rounded-[1.25rem] md:border md:border-card-border',
        className
      )}>
      <div
        className={clsx(
          'source-heading flex min-h-14 shrink-0 items-center gap-2 pr-2',
          mobileNavigation ? 'pl-2' : 'pl-4'
        )}>
        {mobileNavigation || (
          <>
            <span
              aria-hidden="true"
              data-source={meta.value}
              className="source-symbol flex size-6 shrink-0 items-center text-2xl [&_img]:size-6 [&_img]:rounded-md [&_svg]:size-6">
              {icon}
            </span>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 text-[1.0625rem] font-semibold tracking-[-.02em] text-card-header-fg">
              {titleComponent || label}
            </div>
            {knob}
          </>
        )}
        {settingsComponent}
      </div>

      {toolbar}
      <div
        key={scrollKey}
        className="source-list app-scrollbar flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain [&>*]:shrink-0">
        {children}
      </div>
    </div>
  )
}
