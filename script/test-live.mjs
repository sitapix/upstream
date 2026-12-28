// Opt-in only. This test contacts publishers through the actual web build and local feed server.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', open: false }, logLevel: 'error' })
let browser
try {
  browser = await chromium.launch({
    channel: 'chromium',
    executablePath: process.env.CHROMIUM_PATH,
  })
  const page = await browser.newPage({
    viewport: { width: 375, height: 667 },
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto(server.resolvedUrls.local[0])
  await button('Everything').tap()
  const summary = await page.locator('.setup-summary').innerText()
  const count = Number(summary.match(/(\d+) sources/)?.[1])
  assert.ok(count > 0)
  const action = await button('Open dashboard').boundingBox()
  assert.ok(action && action.y + action.height <= 667)
  await button('Open dashboard').tap()
  const columns = page.locator('[data-card-wrapper]')
  await columns.first().waitFor()
  assert.equal(await columns.count(), count)
  await page.locator('[aria-label="Refresh feeds"][aria-busy="false"]').waitFor({ timeout: 35000 })
  const failures = []
  // Columns lazily mount their rows when scrolled into the viewport.
  for (const column of await columns.all()) {
    await column.evaluate((el) => el.scrollIntoView({ inline: 'start', behavior: 'instant' }))
    const name = await column.getAttribute('data-card-wrapper')
    const list = column.locator('.source-list')
    await list
      .locator('.post-row, p, [role=status], button')
      .first()
      .waitFor({ timeout: 3000 })
      .catch((error) => {
        if (error.name !== 'TimeoutError') throw error
      })
    const links = list.locator('a.story-title')
    const usable = await links.evaluateAll(
      (rows) =>
        rows.length > 0 &&
        rows.every((link) => link.textContent.trim() && /^https?:/.test(link.href))
    )
    if (!usable) failures.push(name + ' — ' + (await list.innerText()).slice(0, 140))
    else console.log(name, await links.count(), 'rendered stories')
  }
  assert.deepEqual(failures, [], 'Live sources needing attention: ' + failures.join(', '))
  assert.equal(await page.locator('.new-stories').count(), 0)
  await page.locator('.source-picker').tap()
  const filter = page.getByRole('searchbox', { name: 'Find a source' })
  await filter.fill('hacker news')
  await filter.press('Enter')
  await button('Previous source').waitFor()
  await page.waitForFunction(
    () => document.querySelector('[data-cards-container]').scrollLeft === 0
  )
  await page.locator('.more-topics').tap()
  const topics = page.getByRole('searchbox', { name: 'Find a topic' })
  await topics.waitFor()
  assert.ok(
    await topics.evaluate((el) => {
      const menu = el.closest('[role=menu]')
      return menu.clientHeight < window.innerHeight && getComputedStyle(menu).overflowY === 'auto'
    })
  )
  for (const [term, first] of [
    ['go', 'Golang'],
    ['ai', 'Artificial Intelligence'],
  ]) {
    await topics.fill(term)
    assert.equal(await page.getByRole('menuitemradio').first().textContent(), first)
  }
  await topics.fill('rust')
  assert.equal(await page.getByRole('menuitemradio', { name: 'Rust', exact: true }).count(), 1)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await button('Combined feed').tap()
  await page.locator('.grid .post-row').first().waitFor()
  await page
    .getByRole('link', { name: /comments? on / })
    .first()
    .waitFor()
  await page.setViewportSize({ width: 1366, height: 800 })
  await button('Columns').click()
  await columns.first().waitFor()
  assert.ok(
    await page
      .locator('.dashboard-bar, .workspace-bar, .source-heading .section-title > span.truncate')
      .evaluateAll((els) => els.every((el) => el.scrollWidth <= el.clientWidth + 1))
  )
  assert.deepEqual(errors, [])
  console.log('Live dashboard passed with ' + count + ' sources')
} finally {
  await browser?.close()
  await server.close()
}
