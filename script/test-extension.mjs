// Run against the actual Chrome package in an isolated profile, with no publisher traffic.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const directory = resolve('dist/chrome')
const context = await chromium.launchPersistentContext('', {
  channel: 'chromium',
  executablePath: process.env.CHROMIUM_PATH,
  headless: true,
  args: ['--disable-extensions-except=' + directory, '--load-extension=' + directory],
  viewport: { width: 1280, height: 800 },
  hasTouch: true,
  reducedMotion: 'reduce',
})
context.setDefaultTimeout(20000)

try {
  const errors = []
  const posts = Array.from({ length: 12 }, (_, i) => ({
    title: 'Local article ' + (i + 1),
    url: 'https://example.org/post/' + i + '?topic=test-local',
    description: 'Testing offline reading',
    tag_list: ['webdev'],
  }))
  const markup = '<strong data-feed-probe>Publisher headline</strong>'
  posts[1].title = markup
  await context.route('https://example.org/**', (route) => route.fulfill({ body: 'Article' }))

  const page = await context.newPage()
  const requests = []
  page.on('request', (request) => {
    if (request.url().startsWith('https:')) requests.push(request.url())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto('chrome://newtab/')
  await button('Open dashboard').waitFor()
  assert.match(page.url(), /^chrome-extension:\/\//)
  const link = (name) => page.getByRole('link', { name, exact: true })
  const box = (name) => page.getByRole('checkbox', { name })
  const topicSearch = page.getByRole('searchbox', { name: 'Search topics' })
  await button('Everything').click()
  assert.equal(await box(/Datadog|LogRocket|Lobsters|Krebs/i).count(), 0)
  await box(/GitHub Projects/).uncheck()
  await button('Custom').click()
  assert.ok(await button('Open dashboard').isDisabled())
  await page.getByRole('searchbox', { name: 'Find a source' }).fill('DuckDB')
  await box(/DuckDB/).check()
  await button('Edit topics').click()
  await topicSearch.fill('SQL')
  await button('Select matches').click()
  await button('Done').click()
  // Simulate an upgrade with interrupted edits from a pre-encryption release.
  await page.evaluate((posts) => {
    localStorage.read_post_ids_storage = JSON.stringify({
      state: { readPostIds: ['devto:' + posts[0].url] },
      version: 1,
    })
    localStorage['read_post_ids_storage:pending:1:1:closed'] = JSON.stringify({
      id: 'devto:' + posts[0].url,
      read: false,
    })
    localStorage['read_post_ids_storage:pending:1:2:closed'] = JSON.stringify({
      id: 'devto:' + posts[2].url,
      read: true,
    })
  }, posts)
  await page.reload()
  await button('Custom').waitFor()
  await page.waitForFunction(
    () =>
      localStorage.read_post_ids_storage?.startsWith('up1.') &&
      !Object.keys(localStorage).some((key) => key.includes(':pending:1:'))
  )
  assert.equal(await button('Custom').getAttribute('aria-pressed'), 'true')
  assert.ok(await box(/DuckDB/).isChecked())
  await page.getByText('SQL, PostgreSQL', { exact: true }).waitFor()
  await button('Everything').click()
  assert.equal(await box(/GitHub Projects/).isChecked(), false)
  await button('General').click()
  assert.ok(await box(/GitHub Projects/).isChecked())
  assert.deepEqual(requests, [])
  // Exercise both DOM element types covered by the Firefox validator warnings.
  const blocked = await page.evaluate((html) => {
    const isBlocked = (operation) => {
      try {
        operation()
        return false
      } catch (error) {
        return error instanceof TypeError
      }
    }
    return {
      element: isBlocked(() => {
        document.createElement('div').innerHTML = html
      }),
      customElement: isBlocked(() => {
        document.createElement('test-element').innerHTML = html
      }),
      policy: isBlocked(() => trustedTypes.createPolicy('test-policy', {})),
    }
  }, markup)
  assert.deepEqual(blocked, { element: true, customElement: true, policy: true })
  // Extension-page fetches do not go through Playwright's ordinary HTTP routing.
  await page.evaluate((posts) => {
    window.testRequests = []
    let fail = true
    window.fetch = async (url, options) => {
      window.testRequests.push(String(url))
      if (
        new URL(url).hostname !== 'dev.to' ||
        options.credentials !== 'omit' ||
        options.referrerPolicy !== 'no-referrer'
      ) {
        throw new Error('Unexpected publisher request')
      }
      if (fail) {
        fail = false
        return new Response(null, { status: 503 })
      }
      return Response.json(posts)
    }
  }, posts)
  await button('Privacy policy').click()
  await page.getByRole('dialog').waitFor()
  await page.keyboard.press('Escape')
  for (const box of await page.getByRole('checkbox').all()) await box.uncheck()
  assert.ok(await button('Open dashboard').isDisabled())
  await page.getByRole('checkbox', { name: /DEV.to/ }).check()
  const allRequests = async () => [...requests, ...(await page.evaluate(() => window.testRequests))]
  assert.deepEqual(await allRequests(), [])
  await button('Open dashboard').click()
  await page.getByText(/HTTP 503/).waitFor()
  await page.waitForFunction(
    () =>
      localStorage.preferences_storage?.startsWith('up1.') &&
      !Object.keys(localStorage).some((key) => key.startsWith('preferences_storage:pending:'))
  )
  await button('Try again').click()
  const story = page.getByRole('link', { name: 'Local article 1', exact: true })
  await story.waitFor()
  await page.getByText(markup, { exact: true }).waitFor()
  assert.equal(await page.locator('[data-feed-probe]').count(), 0)
  await story.hover()
  await button('Bookmark post').first().click()
  await button('Jump to source').click()
  await page.locator('[role="menu"]:focus-within').waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('menu').first().waitFor({ state: 'hidden' })
  await page.keyboard.press('/')
  const input = page.getByRole('searchbox')
  await input.fill('unique-local-query')
  await page.getByText(/No matches/).waitFor()
  const fetched = await allRequests()
  assert.ok(fetched.length >= 2)
  assert.ok(fetched.every((url) => !url.includes('unique-local-query')))
  await input.fill('offline')
  await page.getByText('12 results').waitFor()
  await input.press('ArrowDown')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'A')
  await page.keyboard.press('Escape')
  await button('Unread').click()
  await link('Local article 3').waitFor({ state: 'hidden' })
  await story.waitFor()
  const opened = context.waitForEvent('page')
  await story.click()
  const article = await opened
  await article.close()
  await story.waitFor({ state: 'hidden' })
  await button('Unread').click()
  await story.waitFor()
  await page.getByRole('link', { name: 'Bookmarks', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Search bookmarks' }).fill('article')
  await button('Remove Local article 1 from bookmarks').click()
  await button('Undo').click()
  await page.getByRole('link', { name: /Local article 1/ }).waitFor()
  await page.getByRole('link', { name: 'Dashboard' }).click()
  await button('Combined feed').click()
  await story.waitFor()
  await page.waitForFunction(() =>
    [
      'preferences_storage',
      'bookmarks_storage',
      'read_post_ids_storage',
      'REACT_QUERY_OFFLINE_CACHE',
    ].every((name) => localStorage.getItem(name)?.startsWith('up1.'))
  )
  assert.doesNotMatch(
    await page.evaluate(() => JSON.stringify(localStorage)),
    /test-local|example\.org|Local article|unique-local-query/
  )
  await context.setOffline(true)
  await page.reload()
  await page.getByText(/Offline\. Saved stories/).waitFor()
  await story.waitFor()
  await button('Unread').click()
  await story.waitFor({ state: 'hidden' })
  await link('Local article 3').waitFor({ state: 'hidden' })
  await link('Local article 4').waitFor()
  const settings = await context.newPage()
  await settings.goto(page.url().split('#')[0] + '#/settings/general')
  const clear = settings.getByRole('button', { name: 'Clear read history' })
  await clear.click()
  await settings.getByRole('button', { name: 'Cancel' }).click()
  assert.ok(await clear.isEnabled())
  await clear.click()
  await settings.getByRole('button', { name: 'Clear history', exact: true }).click()
  await story.waitFor()
  await link('Local article 3').waitFor()
  assert.ok(await clear.isDisabled())
  await settings.close()
  await button('Unread').click()
  await link('Bookmarks').click()
  await button('Remove Local article 1 from bookmarks').waitFor()
  await link('Dashboard').click()
  await context.setOffline(false)
  await page.getByText(/Offline\. Saved stories/).waitFor({ state: 'hidden' })
  await button('Columns').click()
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 780 })
    await story.waitFor()
    await page.waitForFunction(() =>
      ['.workspace-bar', '.dashboard-bar', '.source-heading'].every((selector) => {
        const el = document.querySelector(selector)
        return el && el.scrollWidth <= el.clientWidth + 1
      })
    )
  }
  // Chromium and Firefox serialize wildcards differently when parsing a URL.
  // A malformed RSS address must fail before the browser shows a permission prompt.
  await page.evaluate(() => {
    window.testRequests = []
    window.fetch = async (url, options) => {
      window.testRequests.push({
        url,
        credentials: options.credentials,
        referrer: options.referrerPolicy,
      })
      const { hostname, pathname } = new URL(url)
      if (hostname === 'hacker-news.firebaseio.com') {
        if (pathname === '/v0/topstories.json') return Response.json([10, 11])
        if (pathname === '/v0/item/10.json')
          return Response.json({
            id: 10,
            title: 'A public story',
            type: 'story',
            time: Math.floor(Date.now() / 1000),
            score: 6,
          })
        if (pathname === '/v0/item/11.json')
          return Response.json({
            id: 11,
            title: 'Excluded post',
            type: 'story',
            time: Math.floor(Date.now() / 1000),
            url: 'https://x.com/example',
          })
      }
      if (hostname === 'api.github.com' && pathname === '/search/repositories') {
        return Response.json({
          items: [
            {
              full_name: 'demo/sample',
              stargazers_count: 75,
              forks_count: 3,
              created_at: '2026-01-02T12:00:00Z',
            },
          ],
        })
      }
      return new Response(null, { status: 503 })
    }
    window.requestedSites = []
    chrome.permissions.request = async ({ origins }) => {
      window.requestedSites.push(...origins)
      return false
    }
    location.hash = '#/settings/sources'
  })
  await button('Add RSS feed').click()
  await page.locator('input[type=url]').fill('https://*.example.org/news')
  await button('Add feed').click()
  await page.getByText(/without wildcards/).waitFor()
  assert.deepEqual(await page.evaluate(() => window.requestedSites), [])
  await page.keyboard.press('Escape')
  await button('DEV.to').click()
  await button('Hacker News').click()
  await button('Product Hunt').click()
  assert.deepEqual(await page.evaluate(() => window.requestedSites), [
    'https://www.producthunt.com/*',
  ])
  await button('GitHub Projects').click()
  await page.getByRole('link', { name: 'Done' }).click()
  await page.getByRole('link', { name: 'A public story' }).waitFor()
  await page.getByText('sample', { exact: true }).waitFor()
  assert.equal(await page.getByText('Excluded post').count(), 0)
  const calls = await page.evaluate(() => window.testRequests)
  assert.equal(calls.length, 5)
  assert.ok(
    calls.every(
      ({ url, credentials, referrer }) =>
        ['hacker-news.firebaseio.com', 'api.github.com'].includes(new URL(url).hostname) &&
        credentials === 'omit' &&
        referrer === 'no-referrer'
    )
  )
  await page.getByRole('link', { name: 'Sources', exact: true }).click()
  await button('GitHub Projects').click()
  await button('Undo').click()
  assert.equal(await button('GitHub Projects').getAttribute('aria-pressed'), 'true')
  await button('GitHub Projects').click()
  await button('Sentry Blog').click()
  await page.setViewportSize({ width: 320, height: 670 })
  await page.getByRole('link', { name: 'Done' }).click()
  await button('Next source').waitFor()
  await button('Unread').waitFor()
  assert.ok(await page.locator('.dashboard-bar').evaluate((el) => el.scrollWidth <= el.clientWidth))
  await page.setViewportSize({ width: 1280, height: 800 })
  await button('Settings for Hacker News').click()
  await page.getByRole('menuitem', { name: 'Remove source' }).click()
  await button('Settings for Hacker News').waitFor({ state: 'hidden' })
  await button('Undo').click()
  await button('Settings for Hacker News').waitFor()
  await link('Topics').click()
  await button('Select all').click()
  await page.getByRole('button', { name: /Show all .* selected topics/ }).click()
  await button('Remove Python').click()
  await topicSearch.fill('Python')
  assert.equal(await button('Python').getAttribute('aria-pressed'), 'false')
  await button('Python').click()
  await topicSearch.clear()
  await button('Clear all').click()
  assert.ok(await button('Clear all').isDisabled())
  await link('Presets').click()
  await button('Mobile').click()
  await button('Apply preset').click()
  await button('Cancel').click()
  await link('Dashboard').click()
  await button('Settings for Hacker News').waitFor()
  await link('Settings').click()
  await link('Presets').click()
  await button('Custom').click()
  await box(/GitHub Projects/).check()
  await button('Apply preset').click()
  await button('Apply changes').click()
  await button('Settings for GitHub Projects').waitFor()
  assert.equal(await button('Settings for Hacker News').count(), 0)
  assert.deepEqual(await page.evaluate(() => window.requestedSites), [
    'https://www.producthunt.com/*',
  ])
  // Only this disposable profile is used. Losing the browser key must never
  // overwrite or downgrade an existing profile, even after another edit.
  await page.waitForFunction(
    () => !Object.keys(localStorage).some((key) => key.includes(':pending:'))
  )
  const records = () =>
    page.evaluate(() =>
      Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.includes('_storage')))
    )
  const saved = await records()
  assert.ok(saved.preferences_storage && saved.bookmarks_storage && saved.read_post_ids_storage)
  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.deleteDatabase('upstream-profile')
        request.onerror = () => reject(request.error)
        request.onblocked = () => reject(new Error('Key database was left open'))
        request.onsuccess = () => resolve()
      })
  )
  await page.reload()
  await page.getByText(/Could not unlock saved data/).waitFor()
  await button('Frontend').click()
  assert.equal(await button('Frontend').getAttribute('aria-pressed'), 'true')
  assert.deepEqual(await records(), saved)
  assert.deepEqual(errors, [])
  console.log('Chrome smoke test passed')
} finally {
  await context.close()
}
