import { useEffect } from 'react'
import { FiAlertCircle } from 'react-icons/fi'
import { useUiStore } from 'src/stores/ui'

export { showToast } from 'src/stores/ui'

export function Toast() {
  const notice = useUiStore((state) => state.notice)
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(
      () => useUiStore.setState({ notice: null }),
      notice.error ? 5000 : 2200
    )
    return () => window.clearTimeout(timer)
  }, [notice])

  return (
    <div
      role="status"
      aria-live={notice?.error ? 'assertive' : 'polite'}
      className="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex justify-center">
      {notice && (
        <div className="flex max-w-sm items-center gap-2 rounded-xl border border-card-border bg-card-bg px-4 py-2 text-sm font-medium text-text-primary shadow-lg">
          {notice.error && <FiAlertCircle aria-hidden="true" className="shrink-0 text-danger" />}
          {notice.message}
        </div>
      )}
    </div>
  )
}
