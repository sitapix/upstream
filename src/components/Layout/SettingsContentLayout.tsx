// Modified by the Upstream project from Hackertab (Apache-2.0).
type SettingsContentLayoutProps = {
  title: string
  description: string
  children: React.ReactNode
  actions?: React.ReactNode
}

export const SettingsContentLayout = ({
  title,
  description,
  actions,
  children,
}: SettingsContentLayoutProps) => {
  return (
    <main className="settings-pane flex h-full min-h-0 flex-col overflow-y-auto [--inset:1rem] md:[--inset:1.25rem] lg:[--inset:2rem]">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 p-(--inset) lg:pb-6">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="page-title">{title}</h1>
          <p className="text-sm text-text-secondary">{description}</p>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center justify-between gap-3">{actions}</div>
        )}
      </header>
      <div className="app-scrollbar @container flex flex-col gap-4 px-(--inset) pb-(--inset) md:min-h-0 md:flex-1 md:overflow-y-auto [&>*]:shrink-0">
        {children}
      </div>
    </main>
  )
}
