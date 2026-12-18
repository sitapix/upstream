import assert from 'node:assert/strict'
import test from 'node:test'
import {
  calendarEntry,
  locationLabel,
} from '../src/features/cards/components/conferencesCard/calendar'
import { parseConferences } from '../src/features/sources/json'

const event = {
  name: 'Build & Test, 2027',
  url: 'https://example.org/conf?day=1&track=2',
  city: 'Montréal',
  country: 'Canada',
  startDate: '2027-05-06',
  endDate: '2027-05-08',
}
const now = new Date(2027, 4, 7).getTime()
const [conference] = parseConferences([event], 'javascript', now)

test('multi-day events stay visible through the last day and invalid ranges are skipped', () => {
  assert.equal(conference.title, event.name)
  assert.equal(parseConferences([event], 'javascript', conference.end_date + 1).length, 0)
  const invalid = { ...event, startDate: '2027-05-09' }
  assert.equal(parseConferences([invalid], 'javascript', now).length, 0)
})

test('calendar links preserve the event title, location, dates and article URL', () => {
  const compactDate = (time: number) => new Date(time).toISOString().replace(/[-:]|\.000/g, '')
  const start = compactDate(conference.start_date)
  const end = compactDate(conference.end_date)
  for (const [provider, title, location, description] of [
    ['Google', 'text', 'location', 'details'],
    ['Outlook', 'subject', 'location', 'body'],
    ['Yahoo', 'title', 'in_loc', 'desc'],
  ] as const) {
    const params = new URL(calendarEntry(provider, conference)).searchParams
    assert.equal(params.get(title), event.name)
    assert.equal(params.get(location), 'Montréal, Canada')
    assert.equal(params.get(description), event.url)
    if (provider === 'Google') assert.equal(params.get('dates'), start + '/' + end)
    if (provider === 'Yahoo') assert.deepEqual([params.get('st'), params.get('et')], [start, end])
    if (provider === 'Outlook') {
      assert.equal(Date.parse(params.get('startdt')!), conference.start_date)
      assert.equal(Date.parse(params.get('enddt')!), conference.end_date)
    }
  }
})

test('Apple Calendar exports one event with escaped punctuation and line breaks', () => {
  const file = calendarEntry('Apple', { ...conference, title: 'One, two; three\nFour' })
  assert.ok(file.includes('SUMMARY:One\\, two\\; three\\nFour\r\n'))
  assert.ok(file.includes('LOCATION:Montréal\\, Canada\r\n'))
  assert.ok(file.endsWith('END:VEVENT\r\nEND:VCALENDAR\r\n'))
  assert.equal(locationLabel({ ...conference, online: true }), 'Online')
})
