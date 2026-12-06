import { useEffect, useRef, type ReactNode } from 'react'
import './Dialog.css'

type Props = {
  open: boolean
  onClose: () => void
  className: string
  labelledBy: string
  children: ReactNode
}

// Обёртка над нативным <dialog>: открытием управляет состояние из вьюмодели,
// Esc и клик по фону закрывают окно через onClose
export function Dialog({ open, onClose, className, labelledBy, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className={className}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="dialog-body">{children}</div>
    </dialog>
  )
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="dialog-close" onClick={onClick} aria-label="Закрыть">
      ×
    </button>
  )
}
