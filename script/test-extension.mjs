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
    url: 'https://example.org/post/' + i,
    description: 'Testing offline reading',
    tag_list: ['webdev'],
  }))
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
  await button('Try again').click()
  const story = page.getByRole('link', { name: 'Local article 1', exact: true })
  await story.waitFor()
  await story.hover()
  await button('Bookmark post').first().click()
  await button('Sources').click()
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
    localStorage.getItem('REACT_QUERY_OFFLINE_CACHE')?.includes('Local article 1')
  )
  await context.setOffline(true)
  await page.reload()
  await page.getByText(/Offline\. Saved stories/).waitFor()
  await story.waitFor()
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
    window.fetch = async () => new Response(null, { status: 503 })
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
  await page.setViewportSize({ width: 320, height: 670 })
  await page.getByRole('link', { name: 'Done' }).click()
  await button('Next source').waitFor()
  await button('Unread').waitFor()
  assert.ok(await page.locator('.dashboard-bar').evaluate((el) => el.scrollWidth <= el.clientWidth))
  assert.deepEqual(errors, [])
  console.log('Chrome smoke test passed')
} finally {
  await context.close()
}
