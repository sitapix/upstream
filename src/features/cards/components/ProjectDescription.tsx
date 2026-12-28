import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { FiChevronDown } from 'react-icons/fi'
import { CardLink } from 'src/components/Elements/CardLink'
import type { Article } from 'src/types'

function ExpandableText({
  headline = false,
  children,
}: {
  headline?: boolean
  children: ReactNode
}) {
  const content = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [clipped, setClipped] = useState(false)

  useLayoutEffect(() => {
    const node = content.current
    if (!node || expanded) return
    const measure = () => setClipped(node.scrollHeight > node.clientHeight + 1)
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    measure()
    return () => observer.disconnect()
  }, [children, expanded])

  return (
    <div
      className={
        'flex min-w-0 items-start gap-1 text-text-secondary' +
        (headline ? '' : ' mt-1 text-sm leading-5')
      }>
      <div
        ref={content}
        className={
          'min-w-0 wrap-anywhere ' + (expanded ? '' : headline ? 'line-clamp-3' : 'line-clamp-2')
        }>
        {children}
      </div>
      {clipped && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={
            (expanded ? 'Collapse ' : 'Expand ') + (headline ? 'headline' : 'description')
          }
          className="pressable ml-auto flex size-11 shrink-0 cursor-pointer items-center justify-center self-center rounded text-sm hover:bg-button-bg hover:text-text-primary [@media(hover:hover)_and_(pointer:fine)]:size-6"
          onClick={() => setExpanded(!expanded)}>
          <FiChevronDown className="disclosure-chevron" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export function ProjectDescription({ text }: { text: string }) {
  return <ExpandableText>{text}</ExpandableText>
}

// Digest titles can contain the entire table of contents. Keep the link and the
// disclosure separate, so expanding the topics never marks the issue read.
export function ArticleTitle({ item, children }: { item: Article; children?: ReactNode }) {
  if (item.source === 'weeklytf' || item.source === 'thisweekinreact') {
    return (
      <ExpandableText headline>
        <CardLink readId={item.id} link={item.url} title={item.title} className="inline!">
          {item.title}
        </CardLink>
      </ExpandableText>
    )
  }
  return (
    <CardLink readId={item.id} link={item.url}>
      {children}
      <span>{item.title}</span>
    </CardLink>
  )
}
