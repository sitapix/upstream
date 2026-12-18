import { FiArrowUpRight, FiGithub, FiStar, FiUsers } from 'react-icons/fi'
import { ClickableItem } from 'src/components/Elements/CardLink'
import type { Project } from './model'
import { age, BookmarkButton, NetworkIcon } from './PostDetails'
import type { RepoInfo } from './queries'

type DiscussionProps = { project: Project; info?: RepoInfo }

export function Discussion({ project, info }: DiscussionProps): React.JSX.Element {
  const url = 'https://github.com/' + project.repo
  return (
    <section aria-label="Project discussion" className="p-4">
      <div className="flex items-center gap-2">
        <ClickableItem
          link={url}
          className="section-title flex min-w-0 flex-1 items-center gap-2 hover:underline">
          <FiGithub className="shrink-0" />
          <span className="wrap-anywhere">{project.repo}</span>
          <FiArrowUpRight className="shrink-0" />
        </ClickableItem>
        <BookmarkButton kind="project" title={project.repo} url={url} source="github" />
      </div>
      {info && (
        <div className="mt-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs tabular-nums text-text-secondary">
            <FiStar />
            {info.stars.toLocaleString()} {info.stars === 1 ? 'star' : 'stars'}
            {info.language && <span className="ml-2">{info.language}</span>}
          </div>
          {info.description && (
            <p className="mt-2 text-sm text-text-secondary wrap-anywhere">{info.description}</p>
          )}
        </div>
      )}
      <h2 className="mt-4 flex items-center gap-1.5 border-b border-card-divider pb-2 text-sm font-semibold">
        <FiUsers /> {project.mentions.length} {project.mentions.length === 1 ? 'post' : 'posts'}{' '}
        from {project.authors} {project.authors === 1 ? 'account' : 'accounts'}
      </h2>
      {project.mentions.map((m) => (
        <article key={m.url} className="border-b border-card-divider py-3 last:border-0 last:pb-0">
          <ClickableItem link={m.url} className="group block text-sm">
            <div className="flex items-center gap-1.5">
              <NetworkIcon name={m.network} />
              <span className="truncate text-sm font-semibold group-hover:underline">
                @{m.author}
              </span>
              <time className="post-time ml-auto" title={new Date(m.time).toLocaleString()}>
                {age(m.time)}
              </time>
            </div>
            {m.text && (
              <p dir="auto" className="mt-1 leading-5 wrap-anywhere">
                {m.text}
              </p>
            )}
            <div className="mt-2 flex items-center gap-1 text-xs text-text-secondary">
              <span className="group-hover:underline">View on {m.network}</span>
              <FiArrowUpRight />
            </div>
          </ClickableItem>
        </article>
      ))}
    </section>
  )
}
