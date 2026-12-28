import { useRef, useState } from 'react'
import { FiArrowLeft, FiCheck } from 'react-icons/fi'
import { Modal } from 'src/components/Elements/Modal/Modal'
import type { Tag } from 'src/config/topics'
import { useUserPreferences } from 'src/stores/preferences'
import { matchingOptions } from 'src/utils/matchingOptions'
import { myStack } from '../hooks/useSelectedTags'

type Props = {
  name: string
  label: string
  globalTag: Tag
  language?: string
  onClose: (back: boolean) => void
}

// A single panel keeps the current choice and filter in reach on narrow screens.
export function SourceTopic({ name, label, globalTag, language, onClose }: Props) {
  const { userSelectedTags, setCardSettings } = useUserPreferences()
  const [query, setQuery] = useState('')
  const back = useRef(false)
  const list = useRef<HTMLDivElement>(null)
  const topics = [
    globalTag,
    myStack,
    ...userSelectedTags.toSorted((a, b) => a.label.localeCompare(b.label)),
  ]
  const current = topics.find((tag) => tag.value === language) ?? globalTag
  const { all } = matchingOptions(topics, query)
  return (
    <Modal
      narrow
      showModal
      header={{ title: label + ' topic' }}
      onClose={() => onClose(back.current)}>
      <form method="dialog" className="flex items-center justify-between gap-2 text-sm">
        <button
          type="submit"
          className="inline-flex min-h-11 shrink-0 items-center gap-1 text-accent hover:underline"
          onClick={() => {
            back.current = true
          }}>
          <FiArrowLeft aria-hidden="true" /> Back
        </button>
        <span className="truncate text-text-secondary" title={current.label}>
          Selected {current.label}
        </span>
      </form>
      <input
        type="search"
        aria-label="Find a topic"
        placeholder="Find a topic"
        autoComplete="off"
        value={query}
        className="mb-2 h-11 w-full rounded-lg bg-card-focus px-3 text-base text-text-primary placeholder:text-text-secondary"
        onChange={(event) => {
          setQuery(event.target.value)
          list.current?.scrollTo(0, 0)
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return
          if (event.key === 'Escape') {
            event.preventDefault()
            event.currentTarget.closest('dialog')?.close()
          }
          if (event.key === 'Enter') {
            event.preventDefault()
            list.current?.querySelector('button')?.click()
          }
        }}
      />
      <div
        ref={list}
        className="app-scrollbar max-h-[clamp(5rem,90dvh-14rem,24rem)] overflow-y-auto overscroll-contain">
        {!all.length && (
          <p role="status" className="p-3 text-sm text-text-secondary">
            No matching topics.
          </p>
        )}
        {all.map((tag) => (
          <button
            type="button"
            key={tag.value}
            aria-pressed={tag === current}
            className="flex min-h-11 w-full items-center justify-between rounded-lg px-3 text-left text-sm hover:bg-card-focus focus-visible:-outline-offset-2 aria-pressed:bg-chip-bg aria-pressed:text-accent"
            onClick={(event) => {
              setCardSettings(name, { language: tag.value })
              event.currentTarget.closest('dialog')?.close()
            }}>
            {tag.label}
            {tag === current && <FiCheck aria-hidden="true" />}
          </button>
        ))}
      </div>
    </Modal>
  )
}
