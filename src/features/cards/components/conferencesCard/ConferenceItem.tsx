import { Menu, MenuItem } from '@szhsin/react-menu'
import { IoIosPin } from 'react-icons/io'
import { LiaCalendarPlus } from 'react-icons/lia'
import { MdAccessTime } from 'react-icons/md'
import {
  CardItemWithActions,
  CardLink,
  CardMetaItem,
  PostActionButton,
} from 'src/components/Elements'
import { useCompactMode, useUserPreferences } from 'src/stores/preferences'
import type { Conference } from 'src/types'
import { CARD_MENU_CLASS, CARD_MENU_ITEM_CLASS } from '../CardSettings'
import { addToCalendar, calendars, locationLabel } from './calendar'

const dates = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric' })

function conferenceStatus(item: Conference, now: number): string {
  if (now > item.end_date) return 'Ended'
  const days = Math.ceil((item.start_date - now) / 86_400_000)
  return days > 0 ? `In ${days} day${days === 1 ? '' : 's'}` : 'Ongoing'
}

export default function ConferenceItem({ item }: { item: Conference }) {
  const compact = useCompactMode()
  const location = locationLabel(item)
  const date = dates.formatRange(item.start_date, item.end_date)

  return (
    <CardItemWithActions
      item={item}
      renderAction={(onOpenChange) => (
        <Menu
          menuButton={
            <PostActionButton label="Add to calendar">
              <LiaCalendarPlus />
            </PostActionButton>
          }
          portal
          onMenuChange={({ open }) => onOpenChange(open)}
          transition
          menuClassName={CARD_MENU_CLASS}>
          {calendars.map((provider) => (
            <MenuItem
              key={provider}
              className={CARD_MENU_ITEM_CLASS}
              onClick={() =>
                addToCalendar(provider, item, useUserPreferences.getState().openLinksNewTab)
              }>
              {provider} Calendar
            </MenuItem>
          ))}
        </Menu>
      )}
      tags={compact ? undefined : item.tags}
      metadata={
        <>
          {location && <CardMetaItem icon={<IoIosPin />}>{location}</CardMetaItem>}
          <CardMetaItem icon={<MdAccessTime />}>
            {compact ? date : `${conferenceStatus(item, Date.now())}, ${date}`}
          </CardMetaItem>
        </>
      }>
      <CardLink link={item.url}>{item.title}</CardLink>
    </CardItemWithActions>
  )
}
