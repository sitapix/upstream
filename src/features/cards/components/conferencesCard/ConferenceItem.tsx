// Modified by the Upstream project from Hackertab (Apache-2.0).
import { MenuItem } from '@szhsin/react-menu'
import { IoIosPin } from 'react-icons/io'
import { LiaCalendarPlus } from 'react-icons/lia'
import { MdAccessTime } from 'react-icons/md'
import {
  CardItemWithActions,
  CardLink,
  CardMetaItem,
  PostActionButton,
  tagLabel,
} from 'src/components/Elements'
import { useCompactMode, useUserPreferences } from 'src/stores/preferences'
import type { Conference } from 'src/types'
import { MENU_ITEM_CLASS, PopupMenu } from 'src/components/Elements/PopupMenu'
import { addToCalendar, calendars, locationLabel } from './calendar'

const dates = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric' })

function conferenceStatus(item: Conference, now: number): string {
  if (now > item.end_date) return 'Ended'
  const days = Math.ceil((item.start_date - now) / 86_400_000)
  return days > 0 ? `In ${days} day${days === 1 ? '' : 's'}` : 'Ongoing'
}

export function ConferenceMeta({ item }: { item: Conference }) {
  const compact = useCompactMode()
  const location = locationLabel(item)
  const date = dates.formatRange(item.start_date, item.end_date)

  return (
    <>
      {location && <CardMetaItem icon={<IoIosPin />}>{location}</CardMetaItem>}
      <CardMetaItem icon={<MdAccessTime />}>
        {compact ? date : `${conferenceStatus(item, Date.now())}, ${date}`}
      </CardMetaItem>
    </>
  )
}

export function CalendarMenu({
  item,
  onOpenChange,
}: {
  item: Conference
  onOpenChange?: (open: boolean) => void
}) {
  return (
    <PopupMenu
      menuButton={
        <PostActionButton label="Add to calendar">
          <LiaCalendarPlus />
        </PostActionButton>
      }
      onMenuChange={({ open }) => onOpenChange?.(open)}>
      {calendars.map((provider) => (
        <MenuItem
          key={provider}
          className={MENU_ITEM_CLASS}
          onClick={() =>
            addToCalendar(provider, item, useUserPreferences.getState().openLinksNewTab)
          }>
          {provider} Calendar
        </MenuItem>
      ))}
    </PopupMenu>
  )
}

export default function ConferenceItem({ item }: { item: Conference }) {
  return (
    <CardItemWithActions
      item={item}
      renderAction={(onOpenChange) => <CalendarMenu item={item} onOpenChange={onOpenChange} />}
      details={item.tags.map(tagLabel).join(' · ')}
      metadata={<ConferenceMeta item={item} />}>
      <CardLink readId={item.id} link={item.url}>
        {item.title}
      </CardLink>
    </CardItemWithActions>
  )
}
