import { createSharedStore } from './sharedStore'

// Only store fingerprints. A scope includes the source and filters, never the
// layout, sort order or the user's search text.
export type Visit = { scope: string; updatedAt: number; ids: string[] }
type Visits = { history: Visit[]; remember: (visits: Visit[]) => void }

export const MAX_VISIT_SCOPES = 64
const fingerprint = /^[0-9a-f]{64}$/

export function mergeVisits(history: Visit[], changes: Visit[]) {
  const byScope = new Map(history.map((entry) => [entry.scope, entry]))
  for (const entry of changes) {
    if (
      !entry ||
      !fingerprint.test(entry.scope) ||
      !Number.isSafeInteger(entry.updatedAt) ||
      !Array.isArray(entry.ids) ||
      !entry.ids.every((id) => fingerprint.test(id))
    )
      continue
    // An older tab can finish a request or open its pending stories later.
    if (entry.updatedAt > (byScope.get(entry.scope)?.updatedAt ?? 0))
      byScope.set(entry.scope, entry)
  }
  return [...byScope.values()].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_VISIT_SCOPES)
}

export const useVisits = createSharedStore<Visits, Visit[]>(
  (send) => ({ history: [], remember: send }),
  {
    name: 'feed_visits_storage',
    reduce: ({ history }, changes) => ({ history: mergeVisits(history, changes) }),
    merge: (saved, current) => {
      const history = (saved as Partial<Visits> | undefined)?.history
      return Array.isArray(history) ? { ...current, history: mergeVisits([], history) } : current
    },
  }
)
