// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useEffect, useState } from 'react'
import { FiAlertCircle, FiCheckCircle, FiCornerUpLeft } from 'react-icons/fi'
import { useUiStore } from 'src/stores/ui'

export { showToast } from 'src/stores/ui'

export function Toast() {
  const notice = useUiStore((state) => state.notice)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (!notice || paused) return
    const timer = window.setTimeout(
      () => useUiStore.setState({ notice: null }),
      notice.undo ? 7000 : notice.error ? 5000 : 2200
    )
    return () => window.clearTimeout(timer)
  }, [notice, paused])

  return (
    <div
      role="status"
      aria-live={notice?.error ? 'assertive' : 'polite'}
      className="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex justify-center">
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
}
