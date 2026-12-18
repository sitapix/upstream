import { useRef, useState } from 'react'
import { FiHome, FiMenu, FiRadio, FiTool, FiX } from 'react-icons/fi'
import { settingsPages } from 'src/routes/settings'
import { classes } from 'src/utils/classes'

const mobileMenu = [
  { name: 'Dashboard', path: '/', icon: FiHome },
  { name: 'Builds', path: '/builds', icon: FiTool },
  { name: 'Social discovery', path: '/social', icon: FiRadio },
  ...settingsPages,
]

export function SettingsNavigation({
  current,
  onNavigate,
}: {
  current: string
  onNavigate?: () => void
}) {
  const mobile = !!onNavigate
  return (
    <nav
      aria-label={mobile ? 'Main navigation' : 'Settings'}
      className={classes(
        'flex-col gap-1',
        mobile ? 'flex' : 'hidden w-48 shrink-0 md:flex lg:w-56'
      )}>
      {(mobile ? mobileMenu : settingsPages).map(({ name, path, icon: Icon }) => (
        <a
          key={path}
          href={'#' + path}
          aria-current={current === path ? 'page' : undefined}
          onClick={onNavigate}
          className={classes(
            'flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium transition-colors md:min-h-11 md:text-[0.9375rem]',
            current === path
              ? 'bg-[var(--control-blue)] text-white'
              : 'text-text-secondary hover:bg-card-focus hover:text-text-primary'
          )}>
          <Icon aria-hidden="true" className="size-[18px]" />
          {name}
        </a>
      ))}
    </nav>
  )
}

export function MobileNavigation({ current }: { current: string }) {
  const drawer = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const close = () => drawer.current?.close()

  return (
    <>
      <button
        type="button"
        aria-label="Open navigation menu"
        aria-expanded={open}
        className="icon-control"
        onClick={() => {
          drawer.current?.showModal()
          setOpen(true)
        }}>
        <FiMenu />
      </button>
      <dialog
        ref={drawer}
        aria-label="Navigation"
        onClose={(event) => setOpen(event.currentTarget.open)}
        className="navigation-sheet app-scrollbar fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto border-0 bg-card-bg p-4 text-text-primary">
        <div className="mb-3 flex items-center justify-between border-b border-card-border pb-3 pl-3">
          <span className="text-xl font-medium">Menu</span>
          <button
            type="button"
            aria-label="Close navigation menu"
            className="icon-control"
            onClick={close}>
            <FiX />
          </button>
        </div>
        <SettingsNavigation current={current} onNavigate={close} />
      </dialog>
    </>
  )
}
