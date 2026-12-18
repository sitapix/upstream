import type { Conference } from 'src/types'
import { downloadFile } from 'src/utils/downloadFile'

export const calendars = ['Google', 'Outlook', 'Yahoo', 'Apple'] as const
type Calendar = (typeof calendars)[number]

export function locationLabel(item: Conference) {
  return item.online ? 'Online' : [item.city, item.country].filter(Boolean).join(', ')
}

function timestamp(time: number) {
  return new Date(time).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
}

function escapeText(text: string) {
  return text.replace(/[\\;,]/g, '\\$&').replace(/\r\n?|\n/g, '\\n')
}

export function calendarEntry(provider: Calendar, item: Conference) {
  const { title, url } = item
  const start = timestamp(item.start_date)
  const end = timestamp(item.end_date)
  const location = locationLabel(item)
  switch (provider) {
    case 'Google':
      return (
        'https://calendar.google.com/calendar/render?' +
        new URLSearchParams({
          action: 'TEMPLATE',
          text: title,
          dates: start + '/' + end,
          details: url,
          location,
        })
      )
    case 'Outlook':
      return (
        'https://outlook.live.com/calendar/0/deeplink/compose?' +
        new URLSearchParams({
          subject: title,
          startdt: new Date(item.start_date).toISOString(),
          enddt: new Date(item.end_date).toISOString(),
          body: url,
          location,
        })
      )
    case 'Yahoo':
      return (
        'https://calendar.yahoo.com/?' +
        new URLSearchParams({
          v: '60',
          title,
          st: start,
          et: end,
          desc: url,
          in_loc: location,
        })
      )
    case 'Apple':
      return [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Upstream//Conferences//EN',
        'BEGIN:VEVENT',
        'UID:' + escapeText(item.id),
        'DTSTAMP:' + timestamp(Date.now()),
        'SUMMARY:' + escapeText(title),
        'DESCRIPTION:' + escapeText(url),
        'LOCATION:' + escapeText(location),
        'DTSTART:' + start,
        'DTEND:' + end,
        'END:VEVENT',
        'END:VCALENDAR',
        '',
      ].join('\r\n')
  }
}

export function addToCalendar(provider: Calendar, item: Conference, newTab: boolean) {
  const entry = calendarEntry(provider, item)
  if (provider !== 'Apple') {
    window.open(entry, newTab ? '_blank' : '_self', 'noopener,noreferrer')
    return
  }
  downloadFile('event.ics', entry, 'text/calendar;charset=utf-8')
}
