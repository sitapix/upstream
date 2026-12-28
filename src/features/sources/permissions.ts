import { BUILD_TARGET } from 'src/config'
import { queryClient } from 'src/lib/react-query'
import { SiteAccessError } from './access'

type PermissionAPI = {
  permissions: {
    request(options: { origins: string[] }): Promise<boolean>
    contains(options: { origins: string[] }): Promise<boolean>
  }
}
declare const browser: PermissionAPI
declare const chrome: PermissionAPI

const permissions =
  BUILD_TARGET === 'extension'
    ? (typeof browser === 'undefined' ? chrome : browser).permissions
    : undefined

// Call request synchronously from the click/submit handler to preserve the user gesture in Firefox.
export async function requestSites(origins: string[]) {
  if (!permissions || !origins.length) return
  const granted = await permissions.request({ origins })
  if (!granted) {
    if (origins.length === 1) throw new SiteAccessError(origins[0])
    throw new Error('Site access declined. You can allow each source separately.')
  }
  // Other open columns can share this grant (including the Builds preview).
  void queryClient.invalidateQueries({
    queryKey: ['direct'],
    predicate: ({ state }) =>
      state.error instanceof SiteAccessError && origins.includes(state.error.site),
    refetchType: 'active',
  })
}

export async function checkSite(site: string | undefined) {
  if (permissions && site && !(await permissions.contains({ origins: [site] }))) {
    throw new SiteAccessError(site)
  }
}
