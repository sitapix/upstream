// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react'
import { Spinner, showToast } from 'src/components/Elements'
import { addCustomFeed } from 'src/features/sources/queries'
import { customFeedUrl } from 'src/features/sources/transport'
import { useUserPreferences } from 'src/stores/preferences'

function checkDuplicate(url: URL): void {
  const { userCustomCards } = useUserPreferences.getState()
  if (userCustomCards.some((card) => card.feedUrl === url.href)) {
    throw new Error('This feed is already in your sources.')
  }
}

type RssSettingProps = { active: boolean; onAdded: () => void }

export function RssSetting({ active, onAdded }: RssSettingProps): React.JSX.Element {
  const inputId = useId()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const request = useRef<AbortController | null>(null)
  const form = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (!active) return
    form.current?.reset()
    setLoading(false)
    setError('')
    return () => request.current?.abort()
  }, [active])

  async function addFeed(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (loading) return
    const data = new FormData(event.currentTarget)
    const controller = new AbortController()
    request.current = controller
    setError('')
    setLoading(true)
    try {
      const url = customFeedUrl(String(data.get('url')))
      checkDuplicate(url)
      const info = await addCustomFeed(url, controller.signal)
      if (controller.signal.aborted || !form.current?.closest('dialog')?.open) return
      checkDuplicate(url)
      const value = `rss:${crypto.randomUUID()}`
      useUserPreferences.getState().addFeed({ ...info, value, type: 'rss' })
      showToast('Feed added')
      onAdded()
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(cause instanceof Error ? cause.message : 'Could not add this feed.')
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  return (
    <form ref={form} onSubmit={addFeed} className="flex flex-col gap-3">
      <label htmlFor={inputId} className="text-sm text-text-secondary">
        Use a public HTTPS feed. Upstream will request access to that site and check the address now
        and on refresh. Avoid links with private tokens.
      </label>
      <input
        id={inputId}
        name="url"
        type="url"
        required
        data-initial-focus
        readOnly={loading}
        autoComplete="url"
        autoCapitalize="none"
        spellCheck={false}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? inputId + '-error' : undefined}
        onChange={() => setError('')}
        placeholder="https://example.org/rss"
        className="min-h-11 w-full min-w-0 rounded-xl border border-border bg-card-header-bg px-4 py-1.5 text-base text-text-primary transition-colors hover:border-text-secondary/50 focus:border-accent md:flex-1 md:text-sm"
      />
      <div
        id={inputId + '-error'}
        role="alert"
        className="text-sm text-red-700 empty:hidden [html[data-theme=dark]_&]:text-red-300">
        {error}
      </div>
      <button
        type="submit"
        disabled={loading}
        aria-busy={loading}
        className="pressable mt-2 inline-flex min-h-11 min-w-28 items-center justify-center gap-2 self-end rounded-full bg-primary px-5 text-sm font-semibold text-white enabled:hover:bg-[var(--control-blue-hover)] disabled:opacity-75">
        {loading && <Spinner className="size-5" />}
        {loading ? 'Checking feed…' : 'Add feed'}
      </button>
    </form>
  )
}
