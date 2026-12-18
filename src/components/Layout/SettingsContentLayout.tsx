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
    <div className="settings-pane flex h-full min-h-0 flex-col gap-5 p-5 md:gap-6 lg:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-text-primary">
            {title}
          </h1>
          <p className="text-sm text-text-secondary">{description}</p>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center justify-between gap-3">{actions}</div>
        )}
      </header>
      <main className="app-scrollbar flex min-h-0 max-w-full flex-1 flex-col gap-4 overflow-y-auto pr-0 md:pr-3">
        {children}
      </main>
    </div>
  )
}
