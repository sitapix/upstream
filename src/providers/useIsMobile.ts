import { useSyncExternalStore } from 'react'

// Match the layout's md breakpoint, including fractional widths at non-default zoom.
const desktop = window.matchMedia('(min-width: 48rem)')
const isMobile = () => !desktop.matches

function subscribe(notify: () => void) {
  desktop.addEventListener('change', notify)
  return () => desktop.removeEventListener('change', notify)
}

export const useIsMobile = () => useSyncExternalStore(subscribe, isMobile)
