import type { TestContext } from 'node:test'
import { useBookmarks } from '../src/stores/bookmarks'
import { useUserPreferences } from '../src/stores/preferences'
import { useReadPosts } from '../src/stores/readPosts'
import { useUiStore } from '../src/stores/ui'

export function installTestWindow(t: TestContext, tab: object): void {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.defineProperty(globalThis, 'window', { configurable: true, value: tab })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'window', original)
    else Reflect.deleteProperty(globalThis, 'window')
    useBookmarks.setState(useBookmarks.initialState)
    useUserPreferences.setState(useUserPreferences.initialState)
    useReadPosts.setState(useReadPosts.initialState)
    useUiStore.setState({ notice: null })
  })
}
