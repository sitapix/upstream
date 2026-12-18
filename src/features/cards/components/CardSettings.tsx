import { Menu, MenuDivider, MenuItem, MenuRadioGroup, SubMenu } from '@szhsin/react-menu'
import '@szhsin/react-menu/dist/index.css'
import '@szhsin/react-menu/dist/transitions/zoom.css'
import { memo } from 'react'
import { AiOutlineCode } from 'react-icons/ai'
import { BsBoxArrowInUpRight } from 'react-icons/bs'
import { FiSliders } from 'react-icons/fi'
import { IoTrashBinOutline } from 'react-icons/io5'
import { LiaSortSolid } from 'react-icons/lia'
import { MdDateRange } from 'react-icons/md'
import type { Tag } from 'src/config/topics'
import { useUserPreferences } from 'src/stores/preferences'
import type { CardPropsType, Option } from 'src/types'
import { getSafeHttpUrl } from 'src/utils/UrlUtils'
import { myStack } from '../hooks/useSelectedTags'

type CardSettingsProps = {
  meta: CardPropsType['meta']
  sortBy?: string
  globalTag?: Tag
  language?: string
  sortOptions?: Option[]
}

export const NEWEST = { label: 'Newest', value: 'published_at', icon: <MdDateRange /> }
export const CARD_MENU_ITEM_CLASS =
  'card-menu-item flex w-full flex-row items-center gap-2 font-sans text-sm [&_svg]:text-[1.1em]'
export const CARD_MENU_CLASS =
  'source-menu !rounded-lg !border !border-card-border !text-text-primary !shadow-lg'

// Both menus mount their children on demand. Only sort topics when a menu opens.
export const LanguageOptions = memo(function LanguageOptions({
  id,
  globalTag,
  language,
  divider,
}: {
  id: string
  globalTag: Tag
  language?: string
  divider?: boolean
}) {
  const tags = useUserPreferences((state) => state.userSelectedTags)
  const option = (tag: Tag) => (
    <MenuItem key={tag.value} className={CARD_MENU_ITEM_CLASS} type="radio" value={tag.value}>
      {tag.label}
    </MenuItem>
  )
  return (
    <MenuRadioGroup
      aria-label="Language"
      value={language}
      onRadioChange={({ value }) =>
        useUserPreferences.getState().setCardSettings(id, { language: value })
      }>
      {tags.toSorted((a, b) => a.label.localeCompare(b.label)).map(option)}
      {divider && <MenuDivider className="!bg-card-border" />}
      {option(globalTag)}
      {option(myStack)}
    </MenuRadioGroup>
  )
})

export const CardSettings = memo(function CardSettings({
  meta: { value: id, link: url },
  sortBy,
  globalTag,
  language,
  sortOptions,
}: CardSettingsProps): React.JSX.Element {
  const openLinksNewTab = useUserPreferences((state) => state.openLinksNewTab)
  const removeCard = useUserPreferences((state) => state.removeCard)
  const setCardSettings = useUserPreferences((state) => state.setCardSettings)
  const hasTopics = useUserPreferences((state) => state.userSelectedTags.length > 0)
  const showLanguage = globalTag && hasTopics
  const link = getSafeHttpUrl(url)

  return (
    <Menu
      menuButton={
        <button
          type="button"
          className="icon-control shrink-0 md:!min-w-8"
          aria-label={`Settings for ${id}`}
          title="Source settings">
          <FiSliders aria-hidden="true" size={16} />
        </button>
      }
      portal
      menuClassName={CARD_MENU_CLASS}
      transition>
      {showLanguage && (
        <SubMenu
          itemProps={{ className: CARD_MENU_ITEM_CLASS }}
          menuClassName={CARD_MENU_CLASS}
          label={
            <span className="flex w-full items-center gap-2">
              <AiOutlineCode /> Language
            </span>
          }>
          <LanguageOptions id={id} globalTag={globalTag} language={language} divider />
        </SubMenu>
      )}
      {sortOptions && (
        <SubMenu
          itemProps={{ className: CARD_MENU_ITEM_CLASS }}
          menuClassName={CARD_MENU_CLASS}
          label={
            <span className="flex w-full items-center gap-2">
              <LiaSortSolid /> Sort by
            </span>
          }>
          {sortOptions.map((option) => (
            <MenuItem
              className={CARD_MENU_ITEM_CLASS}
              key={option.value}
              disabled={sortBy === option.value}
              onClick={() => setCardSettings(id, { sortBy: option.value })}>
              {option.icon} {option.label}
            </MenuItem>
          ))}
        </SubMenu>
      )}
      {(sortOptions || showLanguage) && <MenuDivider className="!bg-card-border" />}
      <MenuItem className={CARD_MENU_ITEM_CLASS} onClick={() => removeCard(id)}>
        <IoTrashBinOutline /> Remove source
      </MenuItem>
      {link && (
        <MenuItem
          className={CARD_MENU_ITEM_CLASS}
          onClick={() =>
            window.open(link, openLinksNewTab ? '_blank' : '_self', 'noopener,noreferrer')
          }>
          <BsBoxArrowInUpRight /> {openLinksNewTab ? 'Open in new tab' : 'Open source'}
        </MenuItem>
      )}
    </Menu>
  )
})
