// Modified by the Upstream project from Hackertab (Apache-2.0).
import { Modal } from './Modal'

type ConfirmModalProps = {
  showModal: boolean
  title: string
  description: string
  onClose: () => void
  confirmLabel?: string
  onConfirm: () => void
}

export function ConfirmModal({
  showModal,
  title,
  description,
  onClose,
  confirmLabel = 'Delete',
  onConfirm,
}: ConfirmModalProps) {
  return (
    <Modal showModal={showModal} onClose={onClose} header={{ title }} narrow>
      <p className="wrap-anywhere text-sm leading-relaxed text-text-secondary">{description}</p>
      <form method="dialog" className="mt-6 flex justify-end gap-2">
        <button
          type="submit"
          data-initial-focus
          className="pressable min-h-11 rounded-full bg-button-bg px-5 text-sm font-medium hover:bg-button-bg-hover">
          Cancel
        </button>
        <button
          type="submit"
          onClick={onConfirm}
          className="pressable min-h-11 rounded-full bg-red-700 px-5 text-sm font-semibold text-white hover:bg-red-800">
          {confirmLabel}
        </button>
      </form>
    </Modal>
  )
}
