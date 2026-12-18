import { useLayoutEffect, useRef, useState } from 'react'
import { FiChevronDown } from 'react-icons/fi'

export function ProjectImage({ src }: { src: string }) {
  return (
    <img
      key={src}
      src={src}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      className="float-right ml-3 size-14 rounded-lg object-cover"
      onError={(event) => {
        event.currentTarget.hidden = true
      }}
    />
  )
}

export function ProjectDescription({ text }: { text: string }) {
  const description = useRef<HTMLParagraphElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [clipped, setClipped] = useState(false)

  useLayoutEffect(() => {
    const node = description.current
    if (!node || expanded) return
    const measure = () => setClipped(node.scrollHeight > node.clientHeight + 1)
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    measure()
    return () => observer.disconnect()
  }, [text, expanded])

  return (
    <div className="mt-1 flex items-start gap-1 text-sm leading-5 text-text-secondary">
      <p
        ref={description}
        className={expanded ? '[overflow-wrap:anywhere]' : 'line-clamp-2 [overflow-wrap:anywhere]'}
      >
        {text}
      </p>
      {clipped && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse description' : 'Expand description'}
          className="pressable ml-auto flex size-8 shrink-0 cursor-pointer items-center justify-center self-center rounded text-sm hover:bg-button-bg hover:text-text-primary [@media(hover:hover)_and_(pointer:fine)]:size-6"
          onClick={() => setExpanded(!expanded)}
        >
          <FiChevronDown className="disclosure-chevron" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
