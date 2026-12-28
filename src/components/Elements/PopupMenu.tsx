import { createContext, useContext } from 'react'
import { Menu, type MenuProps } from '@szhsin/react-menu'
import '@szhsin/react-menu/dist/index.css'
import '@szhsin/react-menu/dist/transitions/zoom.css'

export const MENU_ITEM_CLASS =
  'card-menu-item flex items-center gap-2 font-sans text-sm [&_svg]:shrink-0 [&_svg]:text-[1.1em]'
export const MENU_CLASS = 'source-menu text-text-primary!'

// Portals outside an open native dialog are inert, including for keyboard users.
export const MenuTarget = createContext<HTMLElement | null>(null)

export function PopupMenu(props: MenuProps) {
  const target = useContext(MenuTarget) ?? document.getElementById('menus')
  return (
    <Menu
      portal={{ target }}
      unmountOnClose
      transition
      align="end"
      gap={5}
      viewScroll="close"
      overflow="auto"
      menuClassName={MENU_CLASS}
      {...props}
    />
  )
}
