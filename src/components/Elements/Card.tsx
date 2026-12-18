import { BsRssFill } from 'react-icons/bs'
import type { CardPropsType } from 'src/types'
import { classes } from 'src/utils/classes'

type RootCardProps = CardPropsType & {
  ref?: React.Ref<HTMLDivElement>
  children: React.ReactNode
  titleComponent?: React.ReactNode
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
      className="card-shell flex snap-start flex-col overflow-hidden bg-card-bg md:rounded-[1.25rem] md:border md:border-card-border">
      <div
        className={classes(
          'source-heading flex min-h-14 shrink-0 items-center gap-2 pr-2',
          mobileNavigation ? 'pl-2' : 'pl-4'
        )}>
        {mobileNavigation || (
          <>
            <span
              aria-hidden="true"
              data-source={meta.value}
              className="flex size-6 shrink-0 items-center text-2xl [&_img]:size-6 [&_img]:rounded-md [&_svg]:size-6">
              {cardIcon(meta)}
            </span>
            <div className="section-title flex min-w-0 flex-1 items-center gap-1.5 text-card-header-fg">
              {titleComponent || meta.label}
            </div>
          </>
        )}
        <div className="flex shrink-0 items-center">
          {knob}
          {settingsComponent}
        </div>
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
