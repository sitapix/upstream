// Modified by the Upstream project from Hackertab (Apache-2.0).
import { createStore } from './store'

type UiState = {
  notice: { message: string; error: boolean; undo?: () => void } | null
}

export const useUiStore = createStore<UiState>({ notice: null })

let reportingError = false

export function showToast(message: string, kind: 'info' | 'error' = 'info', undo?: () => void) {
  // A failed synchronous save takes priority over its own success notice, but not a later retry.
  if (kind === 'error') {
    reportingError = true
    queueMicrotask(() => {
      reportingError = false
    })
  } else if (reportingError) return
  useUiStore.setState({ notice: { message, error: kind === 'error', ...(undo && { undo }) } })
}
