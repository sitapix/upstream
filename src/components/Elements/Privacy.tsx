import { useState } from 'react'
import policy from '../../../PRIVACY.md?raw'
import { Modal } from './Modal/Modal'

const [title, ...paragraphs] = policy.trim().split(/(?:\r?\n){2,}/)

export function Privacy() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-accent hover:underline"
        aria-haspopup="dialog">
        Privacy policy
      </button>
      <Modal
        showModal={open}
        onClose={() => setOpen(false)}
        header={{ title: title.slice(2) }}
        wide>
        <div className="space-y-3 text-left text-sm leading-relaxed text-text-secondary wrap-anywhere">
          {paragraphs.map((paragraph) =>
            paragraph.startsWith('## ') ? (
              <h3 key={paragraph} className="pt-2 font-semibold text-text-primary">
                {paragraph.slice(3)}
              </h3>
            ) : (
              <p key={paragraph}>{paragraph}</p>
            )
          )}
        </div>
      </Modal>
    </>
  )
}
