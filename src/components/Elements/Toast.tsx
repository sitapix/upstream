// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useEffect, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { FiAlertCircle, FiCheckCircle, FiCornerUpLeft } from 'react-icons/fi'
import { useUiStore } from 'src/stores/ui'

export { showToast } from 'src/stores/ui'

export function Toast() {
  const notice = useUiStore((state) => state.notice)
  const [paused, setPaused] = useState(false)
  const [target, setTarget] = useState<HTMLDialogElement | null>(null)
  // A page-level Undo is inert while the reader is in a native modal.
  useLayoutEffect(() => {
    const dialog = notice && document.querySelector<HTMLDialogElement>('dialog[open]')
    setTarget(dialog)
    if (!dialog) return
    const restore = () => {
      setTarget(null)
      setPaused(false)
    }
    dialog.addEventListener('close', restore)
    return () => dialog.removeEventListener('close', restore)
  }, [notice])
  useEffect(() => {
    if (!notice || paused) return
    const timer = window.setTimeout(
      () => useUiStore.setState({ notice: null }),
      notice.undo ? 7000 : notice.error ? 5000 : 2200
    )
    return () => window.clearTimeout(timer)
  }, [notice, paused])

  const toast = (
    <div
      role="status"
      aria-live={notice?.error ? 'assertive' : 'polite'}
      className="app-toast pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex justify-center">
      {notice && (
        <div
          onPointerEnter={() => setPaused(true)}
          onPointerLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          className="pointer-events-auto flex max-w-sm items-center gap-2 rounded-xl border border-card-border bg-card-bg px-4 py-2 text-sm font-medium text-text-primary shadow-lg">
          {notice.error ? (
            <FiAlertCircle aria-hidden="true" className="shrink-0 text-danger" />
          ) : (
            <FiCheckCircle aria-hidden="true" className="shrink-0 text-success" />
          )}
          <span className="min-w-0 line-clamp-3 wrap-anywhere">{notice.message}</span>
          {notice.undo && (
            <button
              type="button"
              className="ml-2 flex min-h-10 shrink-0 items-center gap-1 font-semibold text-accent hover:underline"
              onClick={() => {
                setPaused(false)
                useUiStore.setState({ notice: null })
                notice.undo?.()
              }}>
              <FiCornerUpLeft aria-hidden="true" />
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  )
  return target ? createPortal(toast, target) : toast
}
