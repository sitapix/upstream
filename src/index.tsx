import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { createRoot } from 'react-dom/client'
import 'src/assets/tailwind.css'
import { persister, queryClient } from 'src/lib/react-query'
import { AppErrorBoundary } from 'src/providers/AppErrorBoundary'
import { useUserPreferences } from 'src/stores/preferences'
import { resolveThemePreference } from 'src/utils/ThemeUtils'
import { AppRoutes } from './routes/AppRoutes'
import { installChunkLoadRecovery } from './utils/chunkLoadRecovery'

installChunkLoadRecovery()

const container = document.getElementById('root')
if (!container) {
  throw new Error('Failed to find the root element')
}

document.documentElement.dataset.theme = resolveThemePreference(useUserPreferences.getState().theme)

createRoot(container).render(
  <AppErrorBoundary>
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister, buster: 'direct-feeds-v2' }}>
      <AppRoutes />
    </PersistQueryClientProvider>
  </AppErrorBoundary>
)
