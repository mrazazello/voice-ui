import type { ReactNode } from 'react'
import * as RadixDialog from '@radix-ui/react-dialog'
import './Dialog.css'

type Props = {
  open: boolean
  onClose: () => void
  title: string
  // modal — окно по центру, drawer — панель справа
  variant: 'modal' | 'drawer'
  children: ReactNode
}

// Модальное окно на Radix Dialog. Рендерится в портал с обычным z-index
// (а не в top layer, как нативный <dialog>), поэтому тостеры остаются поверх.
// Esc, клик по фону и крестик закрывают окно через onClose.
export function Dialog({ open, onClose, title, variant, children }: Props) {
  return (
    <RadixDialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="dialog-overlay" />
        <RadixDialog.Content className={`dialog ${variant}`} aria-describedby={undefined}>
          <header className="dialog-header">
            <RadixDialog.Title className="dialog-title">{title}</RadixDialog.Title>
            <RadixDialog.Close className="dialog-close" aria-label="Закрыть">
              ×
            </RadixDialog.Close>
          </header>
          {children}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  )
}
