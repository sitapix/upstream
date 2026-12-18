import type { Article } from 'src/types'
import { fieldText } from './json'
import { article, safeLink } from './parsers'

export const campaignViews = ['trending', 'early', 'newest', 'funded', 'ending'] as const
export type CampaignView = (typeof campaignViews)[number]

// PledgeBox needs a separate report for every launch. Only request a page
// for launch-focused views, explicit pagination, or an empty summary feed.
export function launchPageCount(view: CampaignView, requested: number, summariesEmpty: boolean) {
  if (requested > 0) return requested
  return view === 'early' || view === 'newest' || summariesEmpty ? 1 : 0
}

export type Campaign = Article & {
  thumbnail: string
  deadline: number
  pledged: number
  seenAt: number
  measuredAt?: number
  backerGain?: number
  fundingGain?: number
  snapshot?: number
  reportedDay?: string
}
export type CampaignUpdate = { campaigns: Campaign[]; ended: string[] }
export const day = 86_400_000
const lists = ['fastestFunding', 'fastestBackers', 'newlyLaunched', 'endingSoon', 'overfunded']

function campaignLink(value: unknown) {
  const link = safeLink(value)
  if (!link) return
  const url = new URL(link)
  if (
    !['https://kickstarter.com', 'https://www.kickstarter.com'].includes(url.origin) ||
    !/^\/projects\/[\w-]+\/[\w-]+\/?$/.test(url.pathname)
  )
    return
  const path = url.pathname.replace(/\/$/, '')
  return { id: 'kickstarter:' + path, url: 'https://www.kickstarter.com' + path }
}

// Kicksonar publishes separate top-funded and daily movement lists. Amounts use USD.
export function parseCampaigns(
  data: Record<string, unknown>,
  movers: boolean,
  now = Date.now()
): CampaignUpdate {
  const groups = (movers ? lists : ['rows']).map((key) => data?.[key]).filter(Array.isArray)
  if (!groups.length) throw new Error('Kicksonar did not return a campaign list.')
  const campaigns: Campaign[] = []
  const ended: string[] = []
  for (const row of groups.flat()) {
    if ((row?.platform ?? data.platform) !== 'kickstarter' || row?.category_parent !== 'Technology')
      continue
    const link = campaignLink(row.source_url)
    if (!link) continue
    const title = fieldText(row.name)
    const launched = row.launched_at * 1000
    const deadline = row.deadline * 1000
    if (
      ['canceled', 'cancelled', 'successful', 'failed', 'suspended'].includes(row.state) ||
      (deadline > 0 && deadline <= now)
    ) {
      ended.push(link.id)
      continue
    }
    const backers = row.live_backers_count ?? row.backers_count
    const pledged = row.pledged_usd ?? row.live_pledged_usd ?? row.usd_pledged
    if (
      row.state !== 'live' ||
      !title ||
      !Number.isSafeInteger(launched) ||
      launched <= 0 ||
      launched > now ||
      !Number.isSafeInteger(deadline) ||
      deadline <= now ||
      !Number.isSafeInteger(backers) ||
      backers < 0 ||
      !Number.isFinite(pledged) ||
      pledged < 0
    )
      continue
    const image = safeLink(row.image_url)
    const thumb = safeLink(row.image_thumb_url)
    const thumbnail = thumb.startsWith('https://i.kickstarter.com/') ? thumb : ''
    const snapshot = row.latest_snapshot_at * 1000
    const recent = movers && snapshot <= now && snapshot >= now - day
    const measured = movers ? snapshot : row.live_captured_at * 1000
    campaigns.push({
      ...article('kickstarter', link.url, title, ''),
      id: link.id,
      seenAt: now,
      measuredAt: measured > 0 && measured <= now ? measured : undefined,
      published_at: launched,
      description: typeof row.blurb === 'string' ? row.blurb : '',
      thumbnail,
      image_url: image.startsWith('https://i.kickstarter.com/') ? image : thumbnail,
      tags: [typeof row.category_name === 'string' ? row.category_name : 'Technology'],
      points_count: backers,
      pledged,
      deadline,
      snapshot: recent ? snapshot : undefined,
      backerGain:
        recent && Number.isSafeInteger(row.backers_delta_24h) ? row.backers_delta_24h : undefined,
      fundingGain:
        recent && Number.isFinite(row.pledged_delta_24h) ? row.pledged_delta_24h : undefined,
    })
  }
  return { campaigns, ended }
}

export function isCurrent(item: Campaign, now: number) {
  return item.deadline > now && item.seenAt > now - day && item.seenAt <= now
}

// The trackers return partial rankings. Absence from a new ranking does not mean
// a campaign ended. Retain it for one day from its own last appearance.
export function updateCatalog(previous: Campaign[], update: CampaignUpdate, now = Date.now()) {
  const byId = new Map(
    previous.filter((item) => isCurrent(item, now)).map((item) => [item.id, item])
  )
  for (const item of update.campaigns) {
    if (!isCurrent(item, now)) continue
    const old = byId.get(item.id)
    if (!old) {
      byId.set(item.id, item)
      continue
    }
    // Both trackers can report the same campaign. Keep the newest totals
    // and the latest measured change independently, regardless of arrival order.
    const totals = (item.measuredAt ?? 0) >= (old.measuredAt ?? 0) ? item : old
    const change = (item.snapshot ?? 0) > (old.snapshot ?? 0) ? item : old
    byId.set(item.id, {
      ...totals,
      seenAt: Math.max(old.seenAt, item.seenAt),
      thumbnail: item.thumbnail || old.thumbnail,
      snapshot: change.snapshot,
      reportedDay: change.reportedDay,
      backerGain: change.backerGain,
      fundingGain: change.fundingGain,
    })
  }
  for (const id of update.ended) byId.delete(id)
  return [...byId.values()].sort((a, b) => b.seenAt - a.seenAt).slice(0, 200)
}

export function recentGain(item: Campaign, now: number) {
  return item.snapshot && item.snapshot >= now - day ? item.backerGain : undefined
}

export function backersPerDay(item: Campaign, now: number) {
  const change = recentGain(item, now)
  if (change !== undefined) return change
  // Avoid projecting a full day's traffic from the first few hours.
  return item.points_count / Math.max(1, (now - item.published_at) / day)
}

export function rankCampaigns(
  catalog: Campaign[],
  view: CampaignView,
  now = Date.now()
): Campaign[] {
  const selected = catalog.filter((item) => {
    if (!isCurrent(item, now)) return false
    if (view !== 'early') return true
    return (
      item.published_at >= now - 7 * day &&
      item.points_count >= 1 &&
      item.points_count <= 500 &&
      backersPerDay(item, now) > 0
    )
  })
  return selected.sort((a, b) => {
    if (view === 'ending') return a.deadline - b.deadline
    if (view === 'newest') return b.published_at - a.published_at
    if (view === 'funded') return b.pledged - a.pledged
    return backersPerDay(b, now) - backersPerDay(a, now) || b.points_count - a.points_count
  })
}
