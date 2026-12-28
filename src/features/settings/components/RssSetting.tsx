// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react'
import { Spinner, showToast } from 'src/components/Elements'
import { BUILD_TARGET } from 'src/config'
import { addCustomFeed } from 'src/features/sources/queries'
import { customFeedUrl, SiteAccessError } from 'src/features/sources/access'
import { localFeedServer } from 'src/features/sources/transport'
import { useUserPreferences } from 'src/stores/preferences'

function savedFeed(url: string) {
  const { cards, userCustomCards } = useUserPreferences.getState()
  const feed = userCustomCards.find((card) => card.feedUrl === url)
  if (feed && cards.some((card) => card.name === feed.value)) {
    throw new Error('This feed is already in your sources.')
  }
  return feed
}

type Submission =
  { phase: 'idle' | 'permission' | 'checking' } | { phase: 'denied' | 'error'; message: string }

const buttonLabels = {
  idle: 'Add feed',
  permission: 'Waiting for access…',
  checking: 'Checking feed…',
  denied: 'Request access again',
  error: 'Add feed',
}

type RssSettingProps = { active: boolean; onAdded: (value: string) => void }

export function RssSetting({ active, onAdded }: RssSettingProps): React.JSX.Element {
  const inputId = useId()
  const [submission, setSubmission] = useState<Submission>({ phase: 'idle' })
  const { phase } = submission
  const loading = phase === 'permission' || phase === 'checking'
  const message = 'message' in submission ? submission.message : ''
  const submitButton = useRef<HTMLButtonElement>(null)
  const request = useRef<AbortController | null>(null)
  const form = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (!active) {
      form.current?.reset()
      setSubmission({ phase: 'idle' })
      return
    }
    return () => request.current?.abort()
  }, [active])

  useEffect(() => {
    // Chrome drops focus when the button is disabled under its native permission prompt.
    if (active && phase === 'denied') submitButton.current?.focus()
  }, [active, phase])

  async function addFeed(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (loading) return
    const data = new FormData(event.currentTarget)
    const controller = new AbortController()
    request.current = controller
    try {
      const url = customFeedUrl(String(data.get('url')))
      savedFeed(url.href)
      if (BUILD_TARGET === 'extension') setSubmission({ phase: 'permission' })
      const info = await addCustomFeed(url, controller.signal, () =>
        setSubmission({ phase: 'checking' })
      )
      if (controller.signal.aborted || !form.current?.closest('dialog')?.open) return
      // A disabled subscription still owns its ID and saved bookmarks.
      const previous = savedFeed(info.feedUrl) ?? savedFeed(url.href)
      const value = previous?.value ?? `rss:${crypto.randomUUID()}`
      const preferences = useUserPreferences.getState()
      if (previous) preferences.addCard(value, 'rss')
      else preferences.addFeed({ ...info, value, type: 'rss' })
      showToast(previous ? 'Feed enabled' : 'Feed added')
      onAdded(value)
    } catch (cause) {
      if (controller.signal.aborted) return
      if (cause instanceof SiteAccessError) {
        setSubmission({
          phase: 'denied',
          message: `Access to ${new URL(cause.site).hostname} wasn’t granted. You can try again or enter another feed URL.`,
        })
      } else {
        setSubmission({
          phase: 'error',
          message: cause instanceof Error ? cause.message : 'Could not add this feed.',
        })
      }
    }
  }

  return (
    <form ref={form} onSubmit={addFeed} className="flex flex-col gap-3">
      <label htmlFor={inputId} className="text-sm font-semibold">
        RSS or Atom feed URL
      </label>
      <p id={inputId + '-hint'} className="text-sm text-text-secondary">
        Use a public HTTPS feed.{' '}
        {BUILD_TARGET === 'extension'
          ? 'Upstream asks for site access before it loads the feed. You can decline and retry later.'
          : localFeedServer
            ? 'Your local server reads the feed so sites that block browser requests can work.'
            : 'The site must allow this web app to read its feed.'}{' '}
        Avoid links with private tokens.
      </p>
      <input
        id={inputId}
        name="url"
        type="url"
        required
        data-initial-focus
        readOnly={loading}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        aria-invalid={phase === 'error'}
        aria-describedby={inputId + '-hint' + (message ? ' ' + inputId + '-error' : '')}
        onChange={() => {
          if (message) setSubmission({ phase: 'idle' })
        }}
        placeholder="https://example.org/rss"
        className="min-h-11 w-full min-w-0 rounded-xl border border-border bg-card-header-bg px-4 py-1.5 text-base text-text-primary transition-colors hover:border-text-secondary/50 focus:border-accent md:flex-1 md:text-sm"
      />
      <div
        id={inputId + '-error'}
        role="alert"
        className="wrap-anywhere text-sm text-red-700 empty:hidden [html[data-theme=dark]_&]:text-red-300">
        {message}
      </div>
      <button
        ref={submitButton}
        type="submit"
        aria-describedby={phase === 'denied' ? inputId + '-error' : undefined}
        disabled={loading}
        aria-busy={loading}
        className="pressable mt-2 inline-flex min-h-11 min-w-28 items-center justify-center gap-2 self-end rounded-full bg-primary px-5 text-sm font-semibold text-white enabled:hover:bg-[var(--control-blue-hover)] disabled:opacity-75">
        {loading && <Spinner className="size-5" />}
        {buttonLabels[phase]}
      </button>
    </form>
  )
}
