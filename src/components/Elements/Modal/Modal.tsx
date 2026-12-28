// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { FiX } from 'react-icons/fi'
import { MenuTarget } from '../PopupMenu'
import { classes } from 'src/utils/classes'

type ModalProps = {
  showModal: boolean
  onClose: () => void
  narrow?: boolean
  wide?: boolean
  header: { title: string; icon?: ReactNode }
  children: ReactNode
}

export function Modal({ showModal, onClose, narrow, wide, header, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
  const [target, setTarget] = useState<HTMLDivElement | null>(null)

  useLayoutEffect(() => {
    const dialog = ref.current!
    if (!showModal) {
      dialog.close()
      return
    }
    dialog.showModal()
    dialog.scrollTop = 0
    dialog.querySelector<HTMLElement>('[data-initial-focus]')?.focus()
  }, [showModal])

  return (
    <dialog
      ref={ref}
      aria-labelledby={heading}
      closedby="any"
      onKeyDownCapture={(event) => {
        // Escape dismisses the open menu first. The next press closes the dialog.
        if (
          event.key === 'Escape' &&
          event.target instanceof Element &&
          event.target.closest('[role="menu"]')
        ) {
          event.preventDefault()
        }
      }}
      onClose={(event) => {
        if (!event.currentTarget.open) onClose()
      }}
      onClick={(event) => {
        // Older browsers have no native light dismiss. Padding is inside the dialog.
        const dialog = event.currentTarget
        if ('closedBy' in HTMLDialogElement.prototype || event.target !== dialog) return
        const { left, right, top, bottom } = dialog.getBoundingClientRect()
        if (
          event.clientX < left ||
          event.clientX > right ||
          event.clientY < top ||
          event.clientY > bottom
        ) {
          dialog.close()
        }
      }}
      className={classes(
        'app-dialog app-scrollbar fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-3xl border border-card-border bg-card-bg p-5 text-text-primary shadow-2xl sm:p-6',
        narrow ? 'max-w-sm' : wide ? 'max-w-2xl' : 'max-w-md'
      )}>
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2
          id={heading}
          className="flex min-w-0 items-center gap-2 text-xl font-semibold tracking-tight">
          {header.icon && (
            <span aria-hidden="true" className="text-accent">
              {header.icon}
            </span>
          )}
          <span className="wrap-anywhere">{header.title}</span>
        </h2>
        <form method="dialog" className="-my-2 -mr-2">
          <button type="submit" className="icon-control rounded-full" aria-label="Close dialog">
            <FiX aria-hidden="true" />
          </button>
        </form>
      </div>
      <MenuTarget value={target}>{children}</MenuTarget>
      <div ref={setTarget} />
    </dialog>
  )
}
