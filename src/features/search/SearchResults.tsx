import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { FiArrowUpRight, FiBookmark, FiSearch } from 'react-icons/fi'
import { cardsByName } from 'src/config/supportedCards'
import { useGetFeed } from 'src/features/feed/api/getFeed'
import { useBookmarks } from 'src/stores/bookmarks'
import { useUserPreferences } from 'src/stores/preferences'
import { ClickableItem } from 'src/components/Elements/CardLink'
import { tagLabel } from 'src/components/Elements/ColoredLanguagesBadge'
import { sourceLanguage, myStack } from 'src/features/cards/hooks/useSelectedTags'
import { articleTopic } from 'src/features/sources/articleSettings'
import { searchFeeds } from './matches'

export default function SearchResults() {
  const [input, setInput] = useState('')
  const [limit, setLimit] = useState(30)
  const field = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const query = input.trim()
  const bookmarks = useBookmarks((state) => state.userBookmarks)
  const custom = useUserPreferences((state) => state.userCustomCards)
  const [broaden, setBroaden] = useState(false)
  const { activeUserTag, cardsSettings, userSelectedTags } = useUserPreferences()
  const { data, isLoading, error, selected } = useGetFeed(!!query, broaden)
  const scopes = new Set<string>()
  for (const { value, type, label } of selected) {
    if (type === 'rss' || !(articleTopic(value) || value === 'github' || value === 'conferences'))
      continue
    const language = sourceLanguage(cardsSettings[value], activeUserTag)
    const tag =
      language === myStack.value ? myStack : userSelectedTags.find((t) => t.value === language)
    if (tag)
      scopes.add(language === activeUserTag ? 'Topic · ' + tag.label : label + ' · ' + tag.label)
  }
  const results = searchFeeds(
    query,
    query ? data : [],
    bookmarks,
    (source) =>
      cardsByName.get(source)?.label ??
      custom.find((feed) => feed.value === source)?.label ??
      'Bookmark'
  )
  const visible = results.slice(0, query ? limit : 5)

  useLayoutEffect(() => field.current?.focus(), [])

  function onKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || event.altKey || event.metaKey || event.ctrlKey) return
    if (event.key === 'Escape') {
      event.preventDefault()
      field.current?.closest('dialog')?.close()
      return
    }
    const rows = Array.from(list.current?.querySelectorAll('a') ?? [])
    if (event.key === 'Enter' && event.target === field.current && query) {
      event.preventDefault()
      rows[0]?.click()
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    const index = rows.indexOf(event.target as HTMLAnchorElement)
    if (index < 0 && event.target !== field.current) return
    const next = index + (event.key === 'ArrowDown' ? 1 : -1)
    event.preventDefault()
    if (next === -1) field.current?.focus()
    else rows[next]?.focus()
  }

  let summary = 'Search all your selected feeds, including read stories.'
  if (!query && visible.length) summary = 'Recent bookmarks'
  if (query) {
    if (results.length) summary = results.length + (results.length === 1 ? ' result' : ' results')
    else if (isLoading) summary = 'Checking your feeds…'
    else if (error) summary = 'Feeds unavailable. No matching bookmarks.'
    else summary = 'No matches. Try a different word.'
  }

  return (
    <div className="feed-search" onKeyDown={onKeyDown}>
      <label className="flex h-12 items-center gap-3 rounded-xl bg-card-focus px-4 text-text-secondary ring-1 ring-card-divider focus-within:ring-2 focus-within:ring-accent">
        <FiSearch aria-hidden="true" className="shrink-0" />
        <input
          ref={field}
          type="search"
          aria-label="Search feeds and bookmarks"
          autoComplete="off"
          spellCheck={false}
          className="w-full min-w-0 text-base text-text-primary outline-none! placeholder:text-text-secondary"
          placeholder="Title, topic, source or domain"
          value={input}
          onChange={(event) => {
            setInput(event.target.value)
            setLimit(30)
            list.current?.scrollTo(0, 0)
          }}
        />
      </label>
      {!!scopes.size && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 text-sm text-text-secondary">
          <span>{broaden ? 'All topics' : [...scopes].join(' / ')}</span>
          <button
            type="button"
            className="min-h-10 font-medium text-accent hover:underline"
            onClick={() => {
              setBroaden(!broaden)
              setLimit(30)
              list.current?.scrollTo(0, 0)
              field.current?.focus()
            }}>
            {broaden ? 'Use dashboard topics' : 'Search all topics'}
          </button>
        </div>
      )}
      <p className="mb-1 mt-4 text-sm text-text-secondary" role="status">
        {summary}
      </p>
      <div
        ref={list}
        className="app-scrollbar -mx-2 max-h-[min(48dvh,28rem)] overflow-y-auto overscroll-contain px-1">
        {visible.map(({ id, title, url, source, saved, savedSource, matchedTag, excerpt }) => {
          return (
            <ClickableItem
              key={url}
              link={url}
              readId={id}
              savedSource={savedSource}
              className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-card-focus focus-visible:-outline-offset-2 focus-visible:bg-card-focus">
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[0.95rem] font-medium wrap-anywhere">
                  {title}
                </span>
                {excerpt && (
                  <span className="mt-1 line-clamp-2 text-xs text-text-secondary wrap-anywhere">
                    {excerpt}
                  </span>
                )}
                <span className="mt-1 flex items-center gap-1.5 text-xs text-text-secondary">
                  {saved && (
                    <FiBookmark
                      aria-label="Bookmarked"
                      className="shrink-0 text-accent"
                      fill="currentColor"
                    />
                  )}
                  <span className="truncate">
                    {source} · {new URL(url).hostname.replace(/^www\./, '')}
                  </span>
                  {matchedTag && (
                    <span className="max-w-[45%] shrink-0 truncate text-accent" title={matchedTag}>
                      {tagLabel(matchedTag)}
                    </span>
                  )}
                </span>
              </span>
              <FiArrowUpRight className="shrink-0 text-text-secondary" aria-hidden="true" />
            </ClickableItem>
          )
        })}
        {query && results.length > limit && (
          <button
            type="button"
            onClick={() => setLimit(limit + 30)}
            className="min-h-11 w-full text-sm font-medium text-accent">
            Show more results
          </button>
        )}
      </div>
      <div className="mt-3 flex justify-between gap-3 border-t border-card-divider pt-3 text-xs text-text-secondary">
        <span>Search runs locally.</span>
        <span className="hidden sm:inline">↑ ↓ Navigate　↵ Open　Esc Close</span>
      </div>
    </div>
  )
}
