import { lazy, Suspense, useEffect, useState } from 'react'
import { FiSearch } from 'react-icons/fi'
import { Modal } from 'src/components/Elements/Modal/Modal'

const SearchResults = lazy(() => import('./SearchResults'))

export function SearchButton() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (
        event.key !== '/' ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.isComposing ||
        event.defaultPrevented
      )
        return
      if (document.querySelector('dialog[open], [aria-haspopup][aria-expanded="true"]')) return
      if (
        event.target instanceof Element &&
        event.target.closest('input, textarea, select, [contenteditable]')
      )
        return
      event.preventDefault()
      setOpen(true)
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])

  return (
    <>
      <button
        type="button"
        className="search-launch pressable"
        onClick={() => setOpen(true)}
        aria-label="Search feeds and bookmarks"
        aria-haspopup="dialog"
        aria-keyshortcuts="/"
        title="Search feeds and bookmarks (/)">
        <FiSearch aria-hidden="true" />
        <span>Search feeds and bookmarks</span>
        <kbd aria-hidden="true">/</kbd>
      </button>
      {open && (
        <Modal
          wide
          showModal
          onClose={() => setOpen(false)}
          header={{ title: 'Search feeds and bookmarks' }}>
          <Suspense fallback={<p role="status">Loading…</p>}>
            <SearchResults />
          </Suspense>
        </Modal>
      )}
    </>
  )
}
