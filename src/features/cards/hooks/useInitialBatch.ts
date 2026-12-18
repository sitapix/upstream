import { useEffect, useState } from 'react'

// A ranking assembled from several lists can reshuffle the first screen for
// each response. Group closely spaced arrivals, but never wait on a slow list
// for more than 80 ms after the first results become available.
export function useInitialBatch(partial: boolean) {
  const [elapsed, setElapsed] = useState(false)
  useEffect(() => {
    if (!partial) {
      setElapsed(false)
      return
    }
    const timer = window.setTimeout(() => setElapsed(true), 80)
    return () => window.clearTimeout(timer)
  }, [partial])
  return partial && !elapsed
}
