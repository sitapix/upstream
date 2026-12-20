import { BsRssFill } from 'react-icons/bs'
import type { CardPropsType } from 'src/types'
import { classes } from 'src/utils/classes'

type RootCardProps = CardPropsType & {
  ref?: React.Ref<HTMLDivElement>
  children: React.ReactNode
  titleComponent?: React.ReactNode
  view?: React.ReactNode
  toolbar?: React.ReactNode
  scrollKey?: string
  settingsComponent?: React.ReactNode
}

function cardIcon({ type, icon }: CardPropsType['meta']): React.ReactNode {
  if (type !== 'rss') return icon
  return typeof icon === 'string' && icon ? <img src={icon} alt="" /> : <BsRssFill />
}

export function Card({
  ref,
  meta,
  titleComponent,
  view,
  toolbar,
  scrollKey,
  settingsComponent,
  children,
  knob,
  mobileNavigation,
}: RootCardProps): React.JSX.Element {
  return (
    <div
      ref={ref}
      className="card-shell flex snap-start flex-col overflow-hidden bg-card-bg rounded-2xl border border-card-border">
      <div
        className={classes(
          'source-heading flex min-h-14 shrink-0 items-center gap-2 pr-2',
          mobileNavigation ? 'pl-2' : 'pl-4'
        )}>
        {mobileNavigation || (
          <>
            <div className="source-icon relative shrink-0">
              <span
                aria-hidden="true"
                data-source={meta.value}
                className="flex size-[1.3125rem] items-center [&_img]:size-full [&_img]:rounded-md [&_svg]:size-full">
                {cardIcon(meta)}
              </span>
              {knob}
            </div>
            <div className="section-title flex min-w-0 flex-1 items-center gap-1.5 text-card-header-fg">
              {titleComponent || (
                <span className="truncate" title={meta.label}>
                  {meta.label}
                </span>
              )}
            </div>
          </>
        )}
        {view}
        {settingsComponent}
      </div>

      {toolbar}
      <div
        key={scrollKey}
        className="source-list app-scrollbar flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain [&>*]:shrink-0">
        {children}
      </div>
    </div>
  )
}
