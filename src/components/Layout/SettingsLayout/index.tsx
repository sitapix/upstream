// Modified by the Upstream project from Hackertab (Apache-2.0).
import { Suspense } from 'react'
import type { settingsPages } from 'src/routes/settings'
import { SettingsNavigation } from './SettingsNavigation'

export function SettingsLayout({ page }: { page: (typeof settingsPages)[number] }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mx-auto flex min-h-0 w-full max-w-[1240px] flex-1 flex-col md:flex-row md:gap-4 md:px-(--page-gutter) md:py-4">
        <SettingsNavigation current={page.path} />
        <div className="h-full min-h-0 w-full min-w-0 bg-card-bg md:rounded-[1.375rem] md:border md:border-card-border md:shadow-[var(--panel-shadow)] md:flex-1">
          <Suspense fallback={null}>
            <page.Page />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
