// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useRef, useState } from 'react'
import { BsRssFill } from 'react-icons/bs'
import { BiBookmarkMinus } from 'react-icons/bi'
import { RiFileDownloadFill, RiFileUploadFill } from 'react-icons/ri'
import { Button, CardLink, showToast } from 'src/components/Elements'
import { SettingsContentLayout } from 'src/components/Layout/SettingsContentLayout'
import { cardsByName } from 'src/config/supportedCards'
import type { BookmarkedPost } from 'src/features/bookmarks/types'
import { matchesText } from 'src/features/search/matches'
import { removeBookmark, useBookmarks } from 'src/stores/bookmarks'
import { useUserPreferences } from 'src/stores/preferences'
import { downloadFile } from 'src/utils/downloadFile'

type BookmarkItemProps = {
  item: BookmarkedPost
}

const BookmarkItem = ({ item }: BookmarkItemProps) => {
  const source = useUserPreferences((state) =>
    item.sourceType === 'rss'
      ? state.userCustomCards.find((card) => card.value === item.source)
      : cardsByName.get(item.source)
  )

  return (
    <div className="flex items-center gap-3 border-b border-card-divider py-3 first:pt-0 last:border-0 last:pb-0">
      <CardLink
        className="flex-1 flex-col gap-1"
        link={item.url}
        readId={item.storyId}
        savedSource={item.source}>
        <span>{item.title}</span>
        {source ? (
          <div className="flex items-center gap-1.5 text-xs font-normal tracking-normal text-text-secondary">
            {source.type === 'supported' ? (
              <span className="inline-flex size-3.5 shrink-0 items-center justify-center [&_img]:size-3.5 [&_img]:object-contain [&_svg]:size-3.5">
                {source.icon}
              </span>
            ) : (
              <BsRssFill className="size-3.5 shrink-0" />
            )}
            <span>
              {source.label} · {new URL(item.url).hostname}
            </span>
          </div>
        ) : (
          <span className="text-xs text-text-secondary">{new URL(item.url).hostname}</span>
        )}
      </CardLink>
      <div className="ml-auto">
        <button
          className="icon-control"
          aria-label={`Remove ${item.title} from bookmarks`}
          title="Remove bookmark"
          onClick={() => removeBookmark(item)}>
          <BiBookmarkMinus />
        </button>
      </div>
    </div>
  )
}

export default function BookmarkSettings() {
  const inputFile = useRef<HTMLInputElement | null>(null)
  const userBookmarks = useBookmarks((state) => state.userBookmarks)

  const [query, setQuery] = useState('')
  const custom = useUserPreferences((s) => s.userCustomCards)
  const filtered = userBookmarks.filter(({ title, url, source }) =>
    matchesText(
      query,
      title,
      url,
      cardsByName.get(source)?.label ?? custom.find((item) => item.value === source)?.label
    )
  )

  function exportBookmarks(): void {
    downloadFile(
      'upstream-bookmarks.json',
      JSON.stringify(userBookmarks, null, 2),
      'application/json'
    )
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    event.currentTarget.value = ''
    try {
      if (file.size > 5 * 1024 * 1024) {
        showToast('Choose a bookmarks file under 5 MB.', 'error')
        return
      }
      const importData: unknown = JSON.parse(await file.text())
      const count = useBookmarks.getState().importBookmarks(importData)
      if (!count) {
        showToast('No new bookmarks found')
        return
      }
      showToast(`Imported ${count} bookmark${count === 1 ? '' : 's'}`)
    } catch {
      showToast('Could not import this bookmarks file', 'error')
    }
  }

  return (
    <SettingsContentLayout
      title="Bookmarks"
      description="Saved in this browser. Export a backup to take your links with you."
      actions={
        <div className="flex items-center gap-2">
          <input
            type="file"
            id="file"
            ref={inputFile}
            accept="application/json"
            className="hidden"
            onChange={handleFileChange}
          />
          <Button onClick={() => inputFile.current?.click()}>
            <RiFileUploadFill />
            Import
          </Button>
          <Button
            disabled={!userBookmarks.length}
            className="disabled:opacity-50"
            onClick={exportBookmarks}>
            <RiFileDownloadFill />
            Export
          </Button>
        </div>
      }>
      {userBookmarks.length > 0 && (
        <div className="flex items-center gap-3">
          <input
            type="search"
            className="filter-input"
            aria-label="Search bookmarks"
            placeholder="Search bookmarks"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <span role="status" className="shrink-0 text-sm tabular-nums text-text-secondary">
            {filtered.length} saved
          </span>
        </div>
      )}
      <div className="flex flex-col">
        {!userBookmarks.length && (
          <p className="rounded-md bg-card-focus p-5 text-text-secondary">
            Use the bookmark button on a story to save it here.
          </p>
        )}
        {!filtered.length && userBookmarks.length > 0 && (
          <p className="p-4 text-center text-text-secondary">No matching bookmarks.</p>
        )}
        {filtered.map((bm) => (
          <BookmarkItem item={bm} key={bm.url} />
        ))}
      </div>
    </SettingsContentLayout>
  )
}
