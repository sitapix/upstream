// Modified by the Upstream project from Hackertab (Apache-2.0).
import { QueryClientProvider } from '@tanstack/react-query'
import { createRoot } from 'react-dom/client'
import 'src/assets/tailwind.css'
import { queryClient } from 'src/lib/react-query'
import { AppErrorBoundary } from 'src/providers/AppErrorBoundary'
import { AppRoutes } from './routes/AppRoutes'
import { installChunkLoadRecovery } from './utils/chunkLoadRecovery'

installChunkLoadRecovery()

const container = document.getElementById('root')
if (!container) {
  throw new Error('Failed to find the root element')
}

createRoot(container).render(
  <AppErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AppRoutes />
    </QueryClientProvider>
  </AppErrorBoundary>
)
