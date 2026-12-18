import { DomUtils, parseDocument } from 'htmlparser2'
import { day, parseCampaigns } from './kickstarter'
import { hasClass } from './parsers'

// Counts on the listing only prioritize downloads. Display the detailed report.
export function parseLaunchPage(html: string, page: number) {
  const doc = parseDocument(html)
  const projects = new Map<string, number>()
  for (const row of DomUtils.findAll((el) => hasClass(el, 'list-projects-item'), doc)) {
    const link = DomUtils.findOne(
      (el) => el.name === 'a' && el.attribs.href?.startsWith('/projects/'),
      row.children
    )
    const slug = link?.attribs.href.match(/^\/projects\/([\w-]{1,160})$/)?.[1]
    if (!slug) continue
    const count = DomUtils.textContent(row).match(/([\d,]+)\s*Backers\b/i)?.[1]
    projects.set(slug, Number(count?.replace(/,/g, '')) || 0)
  }
  if (!projects.size) throw new Error('No technology launches found on PledgeBox.')
  const more = DomUtils.existsOne(({ name, attribs }) => {
    if (name !== 'a' || !attribs.href?.startsWith('/tracker-list?')) return false
    const query = new URLSearchParams(attribs.href.split('?')[1])
    return query.get('category') === 'technology' && Number(query.get('page')) > page
  }, doc)
  return { projects: [...projects].slice(0, 20), more }
}

// PledgeBox publishes campaign start and end times in Pacific local time.
const pacific = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  timeZoneName: 'longOffset',
})
function offsetAt(instant: number) {
  const zone = pacific.formatToParts(instant).find((part) => part.type === 'timeZoneName')
  return zone?.value.match(/[+-]\d\d:\d\d$/)?.[0]
}

function timestamp(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(value)) return NaN
  const local = value.replace(' ', 'T')
  const date = Date.parse(local + 'Z')
  if (!Number.isFinite(date) || new Date(date).toISOString().slice(0, 19) !== local) return NaN

  // A clock change can fall between the UTC estimate and the actual Pacific instant.
  // Try the earlier offset first for a repeated hour. Neither matches a skipped hour.
  let offset = offsetAt(date)
  for (let attempt = 0; attempt < 2 && offset; attempt++) {
    const instant = Date.parse(local + offset)
    const actual = offsetAt(instant)
    if (actual === offset) return instant / 1000
    offset = actual
  }
  return NaN
}

type Reading = {
  date: string
  updated_at?: string
  total_backers: number
  total_usd_pledged?: string
}
function dailyChange(rows: Reading[], now: number) {
  // The charts pad missing dates and future dates with zeroes. Only compare two
  // dated observations on consecutive days, never the zero-filled placeholders.
  const [last, prior] = rows
    .filter(
      (r) =>
        typeof r?.updated_at === 'string' &&
        r.updated_at &&
        Number.isSafeInteger(r.total_backers) &&
        r.total_backers >= 0
    )
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  if (!prior || Date.parse(last.date) - Date.parse(prior.date) !== day) return
  const snapshot = Date.parse(last.updated_at!.replace(' ', 'T') + 'Z')
  if (!Number.isFinite(snapshot) || snapshot > now || snapshot < now - day) return
  const gain = Number(last.total_usd_pledged) - Number(prior.total_usd_pledged)
  return {
    snapshot,
    reportedDay: last.date,
    backerGain: last.total_backers - prior.total_backers,
    fundingGain: Number.isFinite(gain) ? gain : undefined,
  }
}

// Isolate the JSON object without executing the page's scripts. Count nested
// objects outside strings so line breaks and "};" in project text are harmless.
function projectData(html: string) {
  const marker = /\b(?:const|let|var)\s+projectData\s*=\s*(?=\{)/g
  if (marker.test(html)) {
    const start = marker.lastIndex
    let quoted = false
    let depth = 0
    for (let i = start; i < html.length; i++) {
      const c = html[i]
      if (quoted && c === '\\') i++
      else if (c === '"') quoted = !quoted
      else if (!quoted && c === '{') depth++
      else if (!quoted && c === '}' && --depth === 0) return JSON.parse(html.slice(start, i + 1))
    }
  }
  throw new Error('PledgeBox campaign data is unavailable.')
}

export function parseLaunch(html: string, now = Date.now()) {
  const raw = projectData(html)
  const update = parseCampaigns(
    {
      rows: [
        {
          platform: raw.source,
          state: raw.state,
          name: raw.name,
          blurb: raw.blurb,
          source_url: raw.ks_link,
          image_url: raw.image,
          category_parent: raw.category,
          category_name: raw.sub_category,
          launched_at: timestamp(raw.launched_at),
          deadline: timestamp(raw.deadline),
          live_captured_at:
            typeof raw.updated_at === 'string'
              ? Date.parse(raw.updated_at.replace(' ', 'T') + 'Z') / 1000
              : undefined,
          backers_count: raw.backers_count,
          usd_pledged: raw.usd_pledged ? Number(raw.usd_pledged) : raw.usd_pledged,
        },
      ],
    },
    false,
    now
  )
  const [campaign] = update.campaigns
  if (campaign && Array.isArray(raw.daily_data)) {
    Object.assign(campaign, dailyChange(raw.daily_data, now))
  }
  return update
}
