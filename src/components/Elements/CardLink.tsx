import { useUserPreferences } from 'src/stores/preferences'
import { classes } from 'src/utils/classes'
import { getSafeHttpUrl } from 'src/utils/UrlUtils'

type ClickableItemProps = {
  link: string
  className?: string
  title?: string
  children: React.ReactNode
}

export function ClickableItem({
  link,
  className,
  title,
  children,
}: ClickableItemProps): React.JSX.Element {
  const openLinksNewTab = useUserPreferences((state) => state.openLinksNewTab)
  return (
    <a
      href={getSafeHttpUrl(link) ?? undefined}
      title={title}
      className={className}
      target={openLinksNewTab ? '_blank' : '_self'}
      rel="noopener noreferrer">
      {children}
    </a>
  )
}

export const CardLink = ({ className, ...props }: ClickableItemProps) => (
  <ClickableItem
    {...props}
    className={classes(
      'story-title flex min-w-0 text-text-primary no-underline transition-colors hover:text-accent wrap-anywhere',
      className
    )}
  />
)
