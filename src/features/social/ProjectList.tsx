import clsx from 'clsx'
import type { Ref } from 'react'
import { FiStar, FiUsers } from 'react-icons/fi'
import { useIsMobile } from 'src/providers/useIsMobile'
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
    <div className="flex min-h-0 flex-1 gap-3">
      <div
        ref={ref}
        className="app-scrollbar min-w-0 flex-1 overflow-y-auto rounded-lg border border-card-border bg-card-bg">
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
                className={clsx(
                  'flex w-full cursor-pointer items-center gap-2 border-l-[3px] px-3 py-3 text-left hover:bg-card-focus sm:gap-3 sm:px-4',
                  expanded ? 'border-accent bg-accent/10' : 'border-transparent'
                )}>
                <span className="hidden w-5 shrink-0 text-right text-[13px] text-text-secondary tabular-nums sm:block">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-medium">{project.repo}</span>
                  <span className="block truncate text-[13px] text-text-secondary">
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
                  className={clsx(
                    'flex w-8 shrink-0 items-center justify-end gap-1 text-[13px] tabular-nums',
                    project.authors > 1 && 'font-bold text-accent'
                  )}
                  title="Distinct accounts">
                  <FiUsers />
                  {project.authors}
                </span>
                <span
                  className="hidden w-20 shrink-0 items-center justify-end gap-1 text-[13px] tabular-nums lg:flex"
                  title="GitHub stars">
                  <FiStar />
                  {details?.stars.toLocaleString() ?? '—'}
                </span>
                <span className="w-7 shrink-0 text-right text-[13px] text-text-secondary tabular-nums">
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
