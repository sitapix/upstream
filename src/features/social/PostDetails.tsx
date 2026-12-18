import { FiBookmark } from 'react-icons/fi'
import { SiBluesky, SiMastodon, SiThreads } from 'react-icons/si'
import { useBookmarks } from 'src/stores/bookmarks'
import type { Network } from './model'

const icons = {
  Bluesky: { Icon: SiBluesky, color: '#1689f7' },
  Mastodon: { Icon: SiMastodon, color: '#8673f7' },
  Threads: { Icon: SiThreads, color: 'currentColor' },
}

export function NetworkIcon({ name }: { name: Network }): React.JSX.Element {
  const { Icon, color } = icons[name]
  return <Icon title={name} aria-label={name} className="shrink-0" color={color} />
}

export function age(time: number): string {
  const minutes = Math.floor((Date.now() - time) / 60_000)
  if (minutes < 1) return 'now'
  if (minutes < 60) return minutes + 'm'
  if (minutes < 1440) return Math.floor(minutes / 60) + 'h'
  return Math.floor(minutes / 1440) + 'd'
}

type BookmarkButtonProps = {
  url: string
  title: string
  source: string
  kind: 'project' | 'post'
}

export function BookmarkButton({
  url,
  title,
  source,
  kind,
}: BookmarkButtonProps): React.JSX.Element {
  // GitHub repository names are case insensitive. Post paths can be case sensitive.
  const project = kind === 'project'
  const key = project ? url.toLowerCase() : url
  const saved = useBookmarks((state) =>
    state.userBookmarks.find((item) => (project ? item.url.toLowerCase() : item.url) === key)
  )

  function toggleBookmark(): void {
    const { bookmarkPost, unbookmarkPost } = useBookmarks.getState()
    if (saved) unbookmarkPost(saved)
    else bookmarkPost({ title, url, source, sourceType: 'supported' })
  }

  return (
    <button
      type="button"
      aria-label={saved ? 'Remove bookmark' : 'Bookmark ' + kind}
      aria-pressed={!!saved}
      className={
        project
          ? 'cursor-pointer rounded-md p-1 hover:bg-button-bg-hover'
          : 'icon-control -my-1 -mr-2 aria-pressed:!text-accent'
      }
      onClick={toggleBookmark}>
      <FiBookmark fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}
