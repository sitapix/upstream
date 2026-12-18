import { create } from 'zustand'

type UiState = {
  notice: { message: string; error: boolean } | null
}

export const useUiStore = create<UiState>(() => ({ notice: null }))

let reportingError = false

export function showToast(message: string, kind: 'info' | 'error' = 'info') {
  // A failed synchronous save takes priority over its own success notice, but not a later retry.
  if (kind === 'error') {
    reportingError = true
    queueMicrotask(() => {
      reportingError = false
    })
  } else if (reportingError) return
  useUiStore.setState({ notice: { message, error: kind === 'error' } })
}
