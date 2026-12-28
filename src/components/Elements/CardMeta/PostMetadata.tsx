// Modified by the Upstream project from Hackertab (Apache-2.0).
import { MenuDivider, MenuHeader, MenuItem } from '@szhsin/react-menu'
import { FiCheck, FiCopy, FiMoreHorizontal } from 'react-icons/fi'
import { MENU_ITEM_CLASS, PopupMenu } from '../PopupMenu'

type PostMetadataProps = {
  children?: React.ReactNode
  primaryAction: React.ReactNode
  details?: React.ReactNode
  read: boolean
  toggleRead: () => void
  copyLink: () => void
  onOpenChange: (open: boolean) => void
}

export function PostMetadata({
  children,
  primaryAction,
  details,
  read,
  toggleRead,
  copyLink,
  onOpenChange,
}: PostMetadataProps) {
  return (
    <div className={children ? 'post-metadata flex min-w-0 items-center' : 'contents'}>
      {children && (
        <div className="post-details flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-text-secondary">
          {children}
        </div>
      )}
      <div
        role="group"
        aria-label="Post actions"
        className="post-actions flex shrink-0 items-center">
        {primaryAction}
        <PopupMenu
          onMenuChange={({ open }) => onOpenChange(open)}
          menuButton={
            <button
              type="button"
              aria-label="Show post actions"
              title="More actions"
              className="post-action">
              <FiMoreHorizontal aria-hidden="true" />
            </button>
          }>
          {details && (
            <>
              <MenuHeader className="post-info">{details}</MenuHeader>
              <MenuDivider />
            </>
          )}
          <MenuItem className={MENU_ITEM_CLASS} onClick={toggleRead}>
            <FiCheck /> {read ? 'Mark as unread' : 'Mark as read'}
          </MenuItem>
          <MenuItem className={MENU_ITEM_CLASS} onClick={copyLink}>
            <FiCopy /> Copy link
          </MenuItem>
        </PopupMenu>
      </div>
    </div>
  )
}
