import assert from 'node:assert/strict'
import test from 'node:test'
import {
  backersPerDay,
  day,
  launchPageCount,
  parseCampaigns,
  rankCampaigns,
  updateCatalog,
} from '../src/features/sources/kickstarter'
import { feedUrl } from '../src/features/sources/endpoints'
import { parseLaunch, parseLaunchPage } from '../src/features/sources/pledgebox'
import { mergeFeeds } from '../src/features/feed/api/merge'
import { withKickstarter } from '../src/stores/upgradeSources'

const now = Date.parse('2026-12-10T00:00:00Z')
const campaign = {
  name: 'Tiny laptop',
  category_parent: 'Technology',
  category_name: 'Hardware',
  blurb: 'A pocket computer',
  source_url: 'https://www.kickstarter.com/projects/maker/tiny-laptop',
  image_thumb_url: 'https://i.kickstarter.com/assets/photo.jpg',
  state: 'live',
  launched_at: (now - 10 * day) / 1000,
  deadline: (now + 5 * day) / 1000,
  backers_count: 40,
  usd_pledged: 4000,
  pledged: 560000,
}
const mover = {
  ...campaign,
  platform: 'kickstarter',
  latest_snapshot_at: (now - 3600000) / 1000,
  pledged_usd: 6100,
  live_backers_count: 67,
  backers_delta_24h: 27,
  pledged_delta_24h: 2100,
}
const batch = (rows: unknown[], at = now) =>
  parseCampaigns({ rows, platform: 'kickstarter' }, false, at)
const live = (rows: unknown[]) => batch(rows).campaigns
const movers = (fastestBackers: unknown[]) =>
  parseCampaigns({ fastestBackers }, true, now).campaigns

test('Keep live Kickstarter tech only and restrict project and image URLs', () => {
  const items = live([
    campaign,
    null,
    { ...campaign, platform: 'indiegogo' },
    { ...campaign, state: 'successful' },
    { ...campaign, deadline: now / 1000 },
    { ...campaign, category_parent: 'Games' },
    { ...campaign, source_url: 'https://www.kickstarter.com.example.org/projects/a/b' },
    { ...campaign, source_url: 'javascript:alert(1)' },
    { ...campaign, source_url: 'https://kickstarter.com/discover/a' },
    { ...campaign, launched_at: now / 1000 + 99 },
    { ...campaign, backers_count: null },
  ])
  assert.equal(items.length, 1)
  assert.equal(items[0].pledged, 4000)
  assert.equal(items[0].points_count, 40)
  assert.equal(items[0].image_url, campaign.image_thumb_url)
  assert.equal(
    live([{ ...campaign, image_thumb_url: 'https://example.org/untrusted' }])[0].image_url,
    ''
  )
  assert.throws(() => parseCampaigns({}, true, now))
  assert.throws(() => parseCampaigns({ rows: 'error' }, false, now))
})

test('One campaign across several lists uses the latest backer count and real 24-hour change', () => {
  const moves = parseCampaigns({ fastestFunding: [mover], fastestBackers: [mover] }, true, now)
  const results = rankCampaigns(updateCatalog(live([campaign]), moves, now), 'trending', now)
  assert.equal(results.length, 1)
  const [item] = results
  assert.equal(item.points_count, 67)
  assert.equal(item.pledged, 6100)
  assert.equal(backersPerDay(item, now), 27)
  assert.equal(backersPerDay(movers([{ ...mover, backers_delta_24h: 0 }])[0], now), 0)
  assert.equal(backersPerDay(item, now + day), 67 / 11)
  assert.equal(backersPerDay(live([campaign])[0], now), 4)
  assert.equal(
    backersPerDay(live([{ ...campaign, launched_at: (now - 30000) / 1000 }])[0], now),
    40
  )
  assert.equal(rankCampaigns(moves.campaigns, 'trending', now + 6 * day).length, 0)
})

test('Campaigns survive rotating lists but expire a day after their own last sighting', () => {
  const first = live([campaign])
  const later = now + day / 2
  const next = batch([{ ...campaign, source_url: campaign.source_url + '-two' }], later)
  const catalog = updateCatalog(first, next, later)
  assert.equal(catalog.length, 2)
  assert.deepEqual(rankCampaigns(catalog, 'funded', now + day), next.campaigns)
  assert.equal(rankCampaigns(catalog, 'trending', later + day).length, 0)
  const closing = live([{ ...campaign, deadline: later / 1000 }])
  assert.equal(rankCampaigns(closing, 'ending', later).length, 0)
  assert.equal(updateCatalog(closing, next, later).length, 1)
})

test('Canonical links merge across sources and an explicit closure removes a saved project', () => {
  const tagged = {
    ...campaign,
    source_url: 'https://kickstarter.com/projects/maker/tiny-laptop/?ref=tracker#about',
  }
  const catalog = updateCatalog(live([campaign]), batch([tagged]), now)
  assert.equal(catalog.length, 1)
  assert.equal(catalog[0].url, campaign.source_url)
  for (const state of ['canceled', 'successful', 'failed', 'suspended']) {
    assert.deepEqual(updateCatalog(catalog, batch([{ ...tagged, state }]), now), [])
  }
  const invalid = batch([{ ...tagged, state: 'canceled', platform: 'indiegogo' }])
  assert.deepEqual(updateCatalog(catalog, invalid, now), catalog)
})

test('Newer totals and a measured daily change coexist in either response order', () => {
  const newer = batch([
    { ...campaign, live_captured_at: now / 1000, backers_count: 81, usd_pledged: 7600 },
  ])
  const older = parseCampaigns({ fastestBackers: [mover] }, true, now)
  for (const [a, b] of [
    [newer, older],
    [older, newer],
  ]) {
    const [item] = updateCatalog(a.campaigns, b, now)
    assert.equal(item.points_count, 81)
    assert.equal(item.pledged, 7600)
    assert.equal(backersPerDay(item, now), 27)
    assert.equal(backersPerDay(item, now + day), 81 / 11)
  }
})

test('The saved catalog is bounded and retains the most recently seen projects', () => {
  const rows = Array.from({ length: 200 }, (_, i) => ({
    ...campaign,
    source_url: campaign.source_url + '-' + i,
  }))
  const later = now + 1
  const catalog = updateCatalog(live(rows), batch([campaign], later), later)
  assert.equal(catalog.length, 200)
  assert.equal(catalog[0].url, campaign.source_url)
})

test('Trending, most funded, newest and ending soon use their own metrics', () => {
  const other = {
    ...campaign,
    name: 'Second',
    source_url: 'https://www.kickstarter.com/projects/second/thing',
    launched_at: (now - day) / 1000,
    deadline: (now + day) / 1000,
    usd_pledged: 9000,
    backers_count: 3,
  }
  const rows = live([campaign, other])
  assert.equal(rankCampaigns(rows, 'trending', now)[0].title, campaign.name)
  for (const sort of ['newest', 'ending', 'funded'] as const)
    assert.equal(rankCampaigns(rows, sort, now)[0].title, other.name)
  const [merged] = mergeFeeds([rows])
  assert.equal(merged.source, 'kickstarter')
  assert.equal(merged.url, campaign.source_url)
  assert.equal(merged.image_url, campaign.image_thumb_url)
})

test('Kickstarter endpoints are fixed and adding the default preserves existing layouts', () => {
  for (const id of ['kickstarter', 'kickstarter-movers']) {
    const url = new URL(feedUrl(id, 'ignored', 'ignored'))
    assert.equal(url.origin, 'https://kicksonar.com')
    assert.equal(url.searchParams.get('platform'), 'kickstarter')
  }
  const old = ['hackernews', 'github', 'my news', 'producthunt'].map((name, id) => ({
    name,
    id,
    type: id === 2 ? ('rss' as const) : ('supported' as const),
  }))
  const next = withKickstarter(old)
  assert.deepEqual(
    next.map((c) => c.name),
    ['hackernews', 'github', 'kickstarter', 'my news', 'producthunt']
  )
  assert.equal(next[3].type, 'rss')
  assert.equal(old.length, 4)
  assert.deepEqual(
    next.map((c) => c.id),
    [0, 1, 2, 3, 4]
  )
  assert.deepEqual(withKickstarter(next), next)
  assert.deepEqual(withKickstarter([]), [{ id: 0, name: 'kickstarter', type: 'supported' }])
})

test('Only follow numbered technology listings and campaign slugs from the results', () => {
  const html = `<div class="list-projects-item">
    <a href="/projects/widget-1"></a><a href="/projects/widget-1"></a>
    <div>1,020</div> <div>Backers</div>
    </div><div class="list-projects-item">
    <a href="https://example.org/projects/other"></a><a href="/projects/../other"></a>
    </div><a href="/projects/ad"></a>
    <a href="/tracker-list?category=technology&amp;page=11">Next</a>`
  assert.deepEqual(parseLaunchPage(html, 10), { projects: [['widget-1', 1020]], more: true })
  assert.equal(parseLaunchPage(html, 11).more, false)
  assert.throws(() => parseLaunchPage('Unavailable', 1))
  assert.equal(
    feedUrl('kickstarter-launches', '11'),
    'https://www.pledgebox.com/tracker-list?category=technology&page=11'
  )
  assert.equal(
    feedUrl('kickstarter-detail', 'widget-1'),
    'https://www.pledgebox.com/projects/widget-1'
  )
  for (const tag of ['0', '-1', '1000', '1&category=games'])
    assert.throws(() => feedUrl('kickstarter-launches', tag))
  for (const tag of ['', '../other', 'a?b', 'a%2Fb', 'https://example.org'])
    assert.throws(() => feedUrl('kickstarter-detail', tag))
})

const first = {
  date: '2026-12-08',
  updated_at: '2026-12-08 23:00:00',
  total_backers: 28,
  total_usd_pledged: '2800',
}
const last = {
  date: '2026-12-09',
  updated_at: '2026-12-09 23:00:00',
  total_backers: 40,
  total_usd_pledged: '4000',
}
function launchRow(overrides = {}) {
  return {
    source: 'kickstarter',
    category: 'Technology',
    state: 'live',
    sub_category: 'Hardware',
    name: campaign.name,
    ks_link: campaign.source_url,
    image: campaign.image_thumb_url,
    launched_at: '2026-12-07 16:00:00',
    deadline: '2027-01-07 16:00:00',
    backers_count: 40,
    usd_pledged: '4000.00',
    daily_data: [last, first, { date: '2026-12-10', total_backers: 0 }],
    ...overrides,
  }
}

function launch(overrides = {}) {
  const html =
    '<script>const projectData = ' + JSON.stringify(launchRow(overrides)) + ';\n</script>'
  return parseLaunch(html, now).campaigns[0] ?? null
}

test('Read a multiline tracker report with embedded braces and quoted text as JSON only', () => {
  const name = 'Small "DIY" screen }; for developers'
  const raw = launchRow({ name, updated_at: last.updated_at })
  const html = '<script>let projectData=' + JSON.stringify(raw, null, 2) + ';render()</script>'
  const [item] = parseLaunch(html, now).campaigns
  assert.equal(item.title, name)
  assert.equal(item.measuredAt, now - 3600000)
  assert.throws(() => parseLaunch('<script>const projectData = {"incomplete":true</script>'))
})

test('PledgeBox uses the Pacific offset at launch and deadline across clock changes', () => {
  const item = launch({ launched_at: '2026-03-08 05:30:00', deadline: '2027-11-07 05:30:00' })
  assert.equal(item?.published_at, Date.parse('2026-03-08T12:30:00Z'))
  assert.equal(item?.deadline, Date.parse('2027-11-07T13:30:00Z'))
  assert.equal(launch({ launched_at: '2026-03-08 02:30:00' }), null)
  assert.equal(launch({ launched_at: '2026-02-30 09:00:00' }), null)
})

test('Daily gains need consecutive observations, excluding placeholder days and stale reports', () => {
  const item = launch()!
  assert.equal(item.url, campaign.source_url)
  assert.equal(item.published_at, now - 2 * day)
  assert.equal(item.reportedDay, last.date)
  assert.equal(item.fundingGain, 1200)
  assert.equal(backersPerDay(item, now), 12)
  assert.equal(updateCatalog(live([campaign]), { campaigns: [item], ended: [] }, now).length, 1)
  for (const daily_data of [
    [last],
    [{ date: first.date, total_backers: 0 }, last],
    [{ ...first, date: '2026-12-07' }, last],
    [first, { ...last, updated_at: '2026-12-08 23:00:00' }],
  ]) {
    const fallback = launch({ daily_data })!
    assert.equal(fallback.backerGain, undefined)
    assert.equal(backersPerDay(fallback, now), 20)
  }
  assert.equal(launch({ ks_link: 'https://example.org/projects/a/b' }), null)
  assert.equal(launch({ state: 'canceled' }), null)
  assert.equal(launch({ source: 'indiegogo' }), null)
  assert.equal(launch({ category: 'Design' }), null)
  assert.equal(launch({ deadline: '2026-99-99 00:00:00' }), null)
  assert.throws(() => parseLaunch('<script>const projectData = alert(1);</script>'))
})

test('Early ranks growing first-week projects with 1–500 backers and keeps new arrivals', () => {
  const base = launch()!
  const items = [
    { ...base, id: 'first', points_count: 1, published_at: now - 60000, snapshot: undefined },
    { ...base, id: 'big', points_count: 501 },
    { ...base, id: 'old', published_at: now - 7 * day - 1 },
    { ...base, id: 'no-backers', points_count: 0, snapshot: undefined },
    { ...base, id: 'flat', backerGain: 0 },
    { ...base, id: 'declining', backerGain: -1 },
    { ...base, id: 'fast', points_count: 500, published_at: now - 7 * day },
  ]
  assert.deepEqual(
    rankCampaigns(items, 'early', now).map((i) => i.id),
    ['fast', 'first']
  )
  assert.equal(rankCampaigns(items, 'newest', now).length, items.length)
})

test('summary views open without PledgeBox requests and load one page on demand', () => {
  for (const view of ['trending', 'funded', 'ending'] as const) {
    assert.equal(launchPageCount(view, 0, false), 0)
    assert.equal(launchPageCount(view, 1, false), 1)
    assert.equal(launchPageCount(view, 0, true), 1)
  }
})

test('launch views start with a single page and retain explicit pagination', () => {
  for (const view of ['newest', 'early'] as const) {
    assert.equal(launchPageCount(view, 0, false), 1)
    assert.equal(launchPageCount(view, 0, true), 1)
    assert.equal(launchPageCount(view, 2, false), 2)
  }
})
