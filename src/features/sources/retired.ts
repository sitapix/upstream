// Historical built-in IDs are used only to clean up saved data after an upgrade.
export const retiredSources: ReadonlySet<string> = new Set([
  'reddit',
  'indiehackers',
  'kickstarter',
  'handmade',
  'hackaday',
  'terminaltrove',
  'crowdsupply',
  'hashnode',
  'datadog',
  'logrocket',
  'lobsters',
  'krebs',
])
