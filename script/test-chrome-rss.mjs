// Opt-in, headed test. Follow the terminal instructions in Chrome's native permission sheets.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { checkRss, feeds } from './test-rss.mjs'

const directory = resolve('dist/chrome')
const manifest = JSON.parse(readFileSync(resolve(directory, 'manifest.json'), 'utf8'))
assert.deepEqual(manifest.host_permissions ?? [], [])
const context = await chromium.launchPersistentContext('', {
  channel: 'chromium',
  executablePath: process.env.CHROMIUM_PATH,
  headless: false,
  args: ['--disable-extensions-except=' + directory, '--load-extension=' + directory],
  viewport: { width: 1120, height: 680 },
  reducedMotion: 'reduce',
})

try {
  const page = context.pages()[0]
  const requests = []
  const granted = new Set()
  page.on('request', (request) => requests.push(new URL(request.url()).origin))
  const checkGrants = async () => {
    const origins = await page.evaluate(async () => (await chrome.permissions.getAll()).origins)
    assert.deepEqual(new Set(origins), granted)
  }
  const timeout = 60000
  const onPermission = async (address) => {
    const { hostname, origin } = new URL(address)
    const site = origin + '/*'
    await checkGrants()
    if (granted.has(site)) return // Re-enabling a previously approved subscription.

    const dialog = page.locator('dialog[open]')
    const waiting = dialog.getByRole('button', { name: 'Waiting for access…' })
    const retry = dialog.getByRole('button', { name: 'Request access again' })
    await waiting.waitFor()
    console.log('Choose Deny for ' + hostname)
    await retry.waitFor({ timeout })
    await checkGrants()
    assert.equal(requests.includes(origin), false, 'Publisher contacted without permission')
    assert.equal(await page.locator('#source-group-rss button[aria-pressed]').count(), granted.size)
    const input = dialog.getByRole('textbox')
    assert.ok(await input.isEditable())
    assert.equal(await input.inputValue(), address)
    assert.equal(await input.getAttribute('aria-invalid'), 'false')
    assert.ok((await dialog.getByRole('alert').innerText()).includes(hostname))
    await page.waitForFunction(() => document.activeElement?.textContent === 'Request access again')

    console.log(hostname + ' denied, no request or subscription, retry focused')
    if (granted.size % 2 === 0) await page.keyboard.press('Enter')
    else await retry.click()
    await waiting.waitFor()
    console.log('Choose Allow for ' + hostname)
    await waiting.waitFor({ state: 'hidden', timeout })
    granted.add(site)
    await checkGrants()
    console.log('Granted ' + site + ' only')
  }

  console.log('Chrome ' + context.browser().version() + ' with a disposable profile')
  // Use a separate starter publisher so no custom host is contacted during setup.
  await checkRss(page, 'chrome://newtab/', { starter: /DuckDB/, onPermission })
  assert.equal(granted.size, feeds.length)
  for (const [address] of feeds) assert.ok(requests.includes(new URL(address).origin))
  await checkGrants()
  console.log('Chrome permission and live RSS checks passed')
} finally {
  await context.close()
}
