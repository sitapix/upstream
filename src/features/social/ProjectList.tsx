import type { Ref } from 'react'
import { FiStar, FiUsers } from 'react-icons/fi'
import { useIsMobile } from 'src/providers/useIsMobile'
import { classes } from 'src/utils/classes'
import { Discussion } from './Discussion'
import type { Project } from './model'
import { age, NetworkIcon } from './PostDetails'
import type { RepoInfo } from './queries'

type ProjectListProps = {
  ref: Ref<HTMLDivElement>
  projects: Project[]
  info: Record<string, RepoInfo>
  selection?: string
  onSelect: (key?: string) => void
  empty: string
}

export function ProjectList({
  ref,
  projects,
  info,
  selection,
  onSelect,
  empty,
}: ProjectListProps): React.JSX.Element {
  const mobile = useIsMobile()
  const selected =
    projects.find((project) => project.key === selection) ?? (mobile ? undefined : projects[0])

  return (
    <div className="flex min-h-40 flex-1 gap-(--cards-gap)">
      <div
        ref={ref}
        className="app-scrollbar @container min-w-0 flex-1 overflow-y-auto rounded-lg border border-card-border bg-card-bg">
        {!projects.length && (
          <div role="status" className="px-4 py-12 text-center text-sm text-text-secondary">
            {empty}
          </div>
        )}
        {projects.map((project, i) => {
          const details = info[project.key]
          const expanded = selected === project
          return (
            <div key={project.key} className="border-b border-card-divider last:border-0">
              <button
                type="button"
                aria-pressed={expanded}
                onClick={() => onSelect(mobile && expanded ? undefined : project.key)}
                className={classes(
                  'flex w-full cursor-pointer flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 text-left hover:bg-card-focus',
                  expanded && 'bg-accent/10 inset-shadow-[3px_0_0_var(--action)]'
                )}>
                <span className="hidden w-5 shrink-0 text-right text-xs text-text-secondary tabular-nums @xl:block">
                  {i + 1}
                </span>
                <span className="min-w-0 basis-full @xl:flex-1">
                  <span className="story-title block truncate">{project.repo}</span>
                  <span className="mt-0.5 block truncate text-sm text-text-secondary">
                    {details?.description ||
                      project.mentions[0].text ||
                      'Shared on ' + project.networks.join(', ')}
                  </span>
                </span>
                <span className="flex gap-1 text-sm">
                  {project.networks.map((n) => (
                    <NetworkIcon key={n} name={n} />
                  ))}
                </span>
                <span
                  className={classes(
                    'flex shrink-0 items-center gap-1 text-xs tabular-nums @xl:w-9 @xl:justify-end',
                    project.authors > 1 ? 'font-semibold text-accent' : 'text-text-secondary'
                  )}
                  title="Distinct accounts">
                  <FiUsers />
                  {project.authors}
                </span>
                <span
                  className={classes(
                    'shrink-0 items-center gap-1 text-xs text-text-secondary tabular-nums @xl:flex @xl:w-20 @xl:justify-end',
                    details ? 'flex' : 'hidden'
                  )}
                  title="GitHub stars">
                  <FiStar />
                  {details?.stars.toLocaleString() ?? '—'}
                </span>
                <span className="post-time ml-auto w-8 shrink-0 text-right">
                  {age(project.latest)}
                </span>
              </button>
              {mobile && expanded && (
                <div className="md:hidden">
                  <Discussion project={project} info={details} />
                </div>
              )}
            </div>
          )
        })}
      </div>
      {!mobile && selected && (
        <aside
          key={selected.key}
          className="app-scrollbar hidden w-[35%] min-w-72 overflow-y-auto rounded-lg border border-card-border bg-card-bg md:block">
          <Discussion project={selected} info={info[selected.key]} />
        </aside>
      )}
    </div>
  )
}
