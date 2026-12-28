// Modified by the Upstream project from Hackertab (Apache-2.0).
import { ReadingKey, useReadingPosition } from '../List/readingPosition'
import { useContext } from 'react'
import { MdOutlineDragIndicator } from 'react-icons/md'
import { ColumnMoveContext } from 'src/providers/ColumnMoveContext'
import { showToast } from 'src/stores/ui'
import { BsRssFill } from 'react-icons/bs'
import type { CardPropsType } from 'src/types'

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
  return <BsRssFill />
}

function ColumnHandle({ meta }: CardPropsType) {
  const move = useContext(ColumnMoveContext)
  const icon = (
    <span
      aria-hidden="true"
      data-source={meta.value}
      className="flex size-[1.3125rem] shrink-0 items-center [&_img]:size-full [&_img]:rounded-md [&_svg]:size-full">
      {cardIcon(meta)}
    </span>
  )
  const index = move?.sources.findIndex((card) => card.value === meta.value) ?? -1
  if (!move || move.sources.length < 2 || index < 0) return icon
  return (
    <button
      type="button"
      className="column-handle"
      aria-label={'Reorder ' + meta.label}
      aria-describedby={move.instructions}
      title="Drag to reorder, or press Space and use the arrow keys"
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return
        const button = event.currentTarget
        move.start(index, () => button.focus(), {
          pointer: event.nativeEvent,
          onTap: () => showToast('Drag the handle to reorder columns.'),
        })
      }}
      onClick={(event) => {
        const button = event.currentTarget
        if (event.detail) return
        move.start(index, () => button.focus())
      }}>
      {icon}
      <MdOutlineDragIndicator className="drag-icon" aria-hidden="true" />
    </button>
  )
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
}: RootCardProps): React.JSX.Element {
  const position = useReadingPosition(JSON.stringify([meta.value, scrollKey]))
  return (
    <div
      ref={ref}
      className="card-shell flex snap-start flex-col overflow-hidden bg-card-bg rounded-2xl border border-card-border">
      <div className="source-heading flex min-h-14 shrink-0 items-center gap-2 pr-2 pl-4">
        <ColumnHandle meta={meta} />
        <div className="section-title flex min-w-0 flex-1 items-center gap-1.5 text-card-header-fg">
          {titleComponent || (
            <span className="truncate" title={meta.label}>
              {meta.label}
            </span>
          )}
        </div>
        {view}
        {settingsComponent}
      </div>

      {toolbar}
      <div
        key={position.key}
        ref={position.ref}
        className="source-list app-scrollbar flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain [&>*]:shrink-0">
        <ReadingKey value={position.key}>{children}</ReadingKey>
      </div>
    </div>
  )
}
