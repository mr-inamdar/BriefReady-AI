import { X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
}

const sizeMaxWidths = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-2xl',
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descId = useId()
  const pressedOutsideRef = useRef(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => {
      dialog.returnValue = ''
      onClose()
    }

    dialog.addEventListener('close', handleClose)

    // Fallback for browsers without native `closedby="any"` support
    const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype
    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect()
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      )
    }

    const onPointerDown = (e: PointerEvent) => {
      pressedOutsideRef.current = isOutside(e)
    }

    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutsideRef.current && isOutside(e)) {
        dialog.close()
      }
      pressedOutsideRef.current = false
    }

    if (!supportsClosedBy) {
      dialog.addEventListener('pointerdown', onPointerDown)
      dialog.addEventListener('pointerup', onPointerUp)
    }

    return () => {
      dialog.removeEventListener('close', handleClose)
      if (!supportsClosedBy) {
        dialog.removeEventListener('pointerdown', onPointerDown)
        dialog.removeEventListener('pointerup', onPointerUp)
      }
    }
  }, [onClose])

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      className={`br-modal ${sizeMaxWidths[size]} px-4 sm:px-0`}
    >
      <div className="rounded-[26px] bg-[#F7F4EF] border border-white shadow-[0_32px_90px_-20px_rgba(58,15,52,0.34),0_0_0_1px_rgba(58,15,52,0.1),inset_0_1px_0_rgba(255,255,255,1)] overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-6 sm:px-7 pt-6 pb-4 border-b border-[#3A0F34]/[0.08]">
          <div className="min-w-0">
            <h1
              id={titleId}
              className="font-editorial text-2xl sm:text-[28px] leading-tight text-[#3A0F34]"
            >
              {title}
            </h1>
            {description && (
              <p id={descId} className="mt-1 text-sm text-[#777780]">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close modal"
            className="inline-flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full bg-white/70 border border-[#3A0F34]/10 text-[#704466] hover:text-[#3A0F34] hover:bg-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 sm:px-7 py-5 max-h-[min(70dvh,560px)] overflow-y-auto">
          {children}
        </div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 px-6 sm:px-7 py-4 bg-white/50 border-t border-[#3A0F34]/[0.08]">
            {footer}
          </div>
        )}
      </div>
    </dialog>
  )
}
