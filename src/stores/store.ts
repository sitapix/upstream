import { useSyncExternalStore } from 'react'

export function createStore<State extends object>(initial: State) {
  let state = initial
  const listeners = new Set<(state: State) => void>()

  function subscribe(listener: (state: State) => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  function setState(next: State) {
    if (next === state) return
    state = next
    for (const listener of listeners) listener(state)
  }

  function useStore(): State
  function useStore<T>(select: (state: State) => T): T
  function useStore<T>(select?: (state: State) => T) {
    return useSyncExternalStore(subscribe, () => (select ? select(state) : state))
  }

  return Object.assign(useStore, {
    getState: () => state,
    initialState: initial,
    setState,
    subscribe,
  })
}
