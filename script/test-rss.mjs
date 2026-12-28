// Opt in with pnpm test:rss. This uses public RSS and Atom publishers without fixtures.
import assert from 'node:assert/strict'
import { chromium, firefox } from 'playwright'
import { preview } from 'vite'

export const feeds = [
  ['https://xkcd.com/atom.xml', 'xkcd.com'],
  ['https://hnrss.org/frontpage', 'Hacker News: Front Page'],
  ['https://dev.to/feed', 'DEV Community'],
  ['https://www.schneier.com/feed', 'Schneier on Security'],
  ['https://github.com/denoland/deno/releases.atom', 'Release notes from deno'],
]

export async function checkRss(page, url, { starter = /DEV.to/, onPermission } = {}) {
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  const link = (name) => page.getByRole('link', { name, exact: true })
  const openSources = async () => {
    await page.locator('.source-picker').click()
    await page.getByRole('menuitem', { name: 'Manage sources' }).click()
  }
  const validation = page.locator('dialog[open] [role=alert]')
  const dialog = page.locator('dialog[open]')
  const rss = page.locator('#source-group-rss button[aria-pressed]')
  const column = page.locator('[data-card-wrapper^="rss:"]')
  const ready = () =>
    page.locator('[aria-label="Refresh feeds"][aria-busy="false"]').waitFor({ timeout: 30000 })
  const submit = async (address, failure) => {
    if (!(await dialog.count())) await button('Add RSS feed').click()
    await page.getByRole('textbox', { name: 'RSS or Atom feed URL' }).fill(address)
    await button('Add feed').click()
    if (!failure && onPermission) await onPermission(address)
    await page.waitForFunction(
      () =>
        !document.querySelector('dialog[open]') ||
        !!document.querySelector('dialog[open] [role=alert]')?.textContent,
      null,
      { timeout: 24000 }
    )
    if (failure) {
      assert.match(await validation.innerText(), failure)
    } else {
      assert.equal(
        await dialog.count(),
        0,
        address + ' — ' + (await validation.allTextContents()).join()
      )
      await page.waitForFunction(() => document.activeElement?.closest('#source-group-rss') != null)
    }
  }
  await page.goto(url)
  await button('Custom').click()
  await page.getByRole('checkbox', { name: starter }).check()
  await button('Open dashboard').click()
  await openSources()
  const search = page.getByRole('searchbox', { name: 'Find a source' })
  await search.fill('no feed here')
  await submit('http://example.org/rss', /HTTPS/)
  await submit('https://user:pass@example.org/rss', /credentials/)
  for (const [address, label] of feeds) {
    await submit(address)
    assert.equal(await search.inputValue(), '')
    assert.equal(await rss.filter({ hasText: label }).getAttribute('aria-pressed'), 'true')
    console.log('Added', address)
  }
  await submit(feeds[0][0] + '#duplicate', /already/)
  await submit('https://www.schneier.com/feed/', /already/)
  await submit('https://xkcd.com/', /RSS or Atom/)
  await button('Close dialog').click()
  const first = rss.filter({ hasText: feeds[0][1] })
  const id = await first.getAttribute('id')
  await first.click()
  await page.locator('#source-group-rss [aria-pressed=false]').waitFor()
  await submit(feeds[0][0])
  assert.equal(await first.getAttribute('id'), id)
  assert.equal(await rss.count(), feeds.length)
  await link('Done').click()
  const verify = async () => {
    await column.first().waitFor()
    await ready()
    assert.equal(await column.count(), feeds.length)
    for (const [i, col] of (await column.all()).entries()) {
      await col.evaluate((el) => el.scrollIntoView({ inline: 'start', behavior: 'instant' }))
      const stories = col.locator('a.story-title')
      await stories.first().waitFor()
      const actual = await stories.evaluateAll((links) =>
        links.map((a) => [a.href, a.textContent.trim()])
      )
      assert.ok(actual.every(([href, title]) => /^https?:/.test(href) && title))
      assert.equal(new Set(actual.map(([href]) => href)).size, actual.length)
      console.log(
        i + 1,
        (await col.locator('.section-title').innerText()).trim(),
        actual.length,
        'stories'
      )
    }
    assert.equal(await page.getByRole('button', { name: /Allow access|Try again/ }).count(), 0)
  }
  await verify()
  await page.reload()
  await verify()
  await button('Refresh feeds').click()
  await page.getByText('Feeds refreshed', { exact: true }).waitFor({ timeout: 30000 })
  await verify()
  // A subscription can be removed without deleting the reader's saved stories.
  const xkcd = column.filter({ has: page.locator('.section-title', { hasText: 'xkcd.com' }) })
  const story = xkcd.locator('a.story-title').first()
  const title = await story.innerText()
  const href = await story.getAttribute('href')
  const bookmark = xkcd.getByRole('button', { name: 'Bookmark post' }).first()
  assert.notEqual(await bookmark.evaluate((el) => getComputedStyle(el).pointerEvents), 'none')
  await bookmark.click()
  await button('Combined feed').click()
  const combined = page.locator('.grid .post-row').filter({ hasText: title }).first()
  await combined.getByText('xkcd.com', { exact: true }).first().waitFor()
  await combined.getByRole('button', { name: 'Remove bookmark' }).waitFor({ state: 'attached' })
  await button('Columns').click()
  await openSources()
  await button('Remove xkcd.com').click()
  await button('Cancel').click()
  assert.equal(await rss.count(), feeds.length)
  await button('Remove xkcd.com').click()
  await button('Delete').click()
  assert.equal(await rss.count(), feeds.length - 1)
  await page.reload()
  await rss.first().waitFor()
  assert.equal(await rss.count(), feeds.length - 1)
  await link('Done').click()
  await column.first().waitFor()
  assert.equal(await column.count(), feeds.length - 1)
  await link('Bookmarks').click()
  const saved = page.getByRole('link').filter({ hasText: title })
  await saved.waitFor()
  assert.equal(await saved.getAttribute('href'), href)
  assert.deepEqual(errors, [])
}

if (import.meta.main) {
  const server = await preview({ preview: { host: '127.0.0.1', open: false }, logLevel: 'error' })
  try {
    for (const engine of [chromium, firefox]) {
      const browser = await engine.launch(
        engine === chromium
          ? { channel: 'chromium', executablePath: process.env.CHROMIUM_PATH }
          : {}
      )
      try {
        console.log(engine.name(), browser.version())
        const page = await browser.newPage({
          viewport: { width: 390, height: 740 },
          reducedMotion: 'reduce',
        })
        await checkRss(page, server.resolvedUrls.local[0])
        console.log('Passed', engine.name())
      } finally {
        await browser.close()
      }
    }
  } finally {
    await server.close()
  }
}
