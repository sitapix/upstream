import { useState } from 'react'
import { FiActivity, FiArrowUpRight, FiLink } from 'react-icons/fi'
import { ClickableItem } from 'src/components/Elements/CardLink'
import { age, BookmarkButton, NetworkIcon } from './PostDetails'
import type { TechPost } from './tech'

function PostCard({ post }: { post: TechPost }): React.JSX.Element {
  const [expanded, setExpanded] = useState(false)
  const host = post.link && new URL(post.link).hostname.replace(/^www\./, '')
  const long = post.text.length > 200
  return (
    <article className="flex min-w-0 flex-col gap-2 rounded-lg border border-card-border bg-card-bg px-4 pt-3 pb-2 transition-colors hover:border-text-secondary/40">
      <div className="flex items-center gap-2 text-sm">
        <NetworkIcon name={post.network} />
        <ClickableItem link={post.url} className="truncate font-semibold hover:underline">
          @{post.author}
        </ClickableItem>
        <time
          className="post-time ml-auto shrink-0"
          title={new Date(post.time).toLocaleString()}>
          {age(post.time)}
        </time>
        <BookmarkButton
          kind="post"
          url={post.url}
          title={'@' + post.author + ' — ' + post.text.slice(0, 150)}
          source={post.network.toLowerCase()}
        />
      </div>
      <p className="text-base leading-6 wrap-anywhere" dir="auto">
        {long && !expanded ? post.text.slice(0, 200).trimEnd() + '…' : post.text}
        {long && (
          <button
            type="button"
            className="ml-1 cursor-pointer text-[13px] font-semibold text-text-secondary hover:underline"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Less' : 'More'}
          </button>
        )}
      </p>
      {post.link && (
        <ClickableItem
          link={post.link}
          title={post.link}
          className="flex min-w-0 items-center gap-1.5 rounded-md bg-button-bg px-3 py-2 text-sm hover:bg-button-bg-hover">
          <FiLink className="shrink-0 text-text-secondary" />
          <span className="truncate">{post.title || host}</span>
          {post.title && (
            <span className="ml-auto max-w-[38%] shrink-0 truncate text-xs text-text-secondary">
              {host}
            </span>
          )}
        </ClickableItem>
      )}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 text-xs text-text-secondary">
        <ClickableItem
          link={post.url}
          className="inline-flex min-h-11 items-center gap-1 text-text-secondary hover:text-accent hover:underline md:min-h-9">
          View on {post.network}
          <FiArrowUpRight />
        </ClickableItem>
        {post.responses > 0 && (
          <span className="inline-flex items-center gap-1" title="Likes, replies and reposts">
            <FiActivity />
            {post.responses.toLocaleString()}{' '}
            {post.responses === 1 ? 'interaction' : 'interactions'}
          </span>
        )}
      </div>
    </article>
  )
}

export function TechTimeline({ posts, empty }: { posts: TechPost[]; empty: string }) {
  const [limit, setLimit] = useState(36)
  return (
    <div className="app-scrollbar min-h-40 flex-1 overflow-y-auto">
      {!posts.length && (
        <p role="status" className="px-4 py-12 text-center text-sm text-text-secondary">
          {empty}
        </p>
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,22rem),1fr))] gap-(--cards-gap)">
        {posts.slice(0, limit).map((post) => (
          <PostCard key={post.url} post={post} />
        ))}
      </div>
      {limit < posts.length && (
        <button
          type="button"
          onClick={() => setLimit(limit + 36)}
          className="mx-auto my-3 block cursor-pointer rounded-lg bg-button-bg px-4 py-2 text-sm hover:bg-button-bg-hover">
          Show more posts
        </button>
      )}
    </div>
  )
}
