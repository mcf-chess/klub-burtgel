import { useEffect, useId, useRef, type ReactNode } from 'react'

interface FieldProps {
  label: string
  error?: string
  hint?: string
  className?: string
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode
}

export function Field({ label, error, hint, className = '', children }: FieldProps) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-medium">{label}</label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': error || hint ? `${id}-note` : undefined })}
      {error ? <ErrorText id={`${id}-note`}>{error}</ErrorText>
        : hint && <p id={`${id}-note`} className="mt-1.5 text-[0.9375rem] text-soft">{hint}</p>}
    </div>
  )
}

export function ErrorText({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-1.5 text-[0.9375rem] text-coral">
      {children}
    </p>
  )
}

export function Alert({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-coral-soft border border-coral/40 px-5 py-4 text-[#8c1d18]">
      <div>{children}</div>
      {action}
    </div>
  )
}

interface ModalProps {
  label: string
  onClose: () => void
  variant?: 'center' | 'drawer'
  /** Хадгалаагүй өөрчлөлттэй үед гадна талд дарж санамсаргүй хаахаас сэргийлнэ. */
  locked?: boolean
  children: ReactNode
}

export function Modal({ label, onClose, variant = 'center', locked, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => { e.preventDefault(); if (!locked) onClose() }}
      onMouseDown={(e) => { if (e.target === ref.current && !locked) onClose() }}
      className={variant === 'drawer'
        ? 'drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-2xl overflow-y-auto overscroll-contain bg-white'
        : 'm-auto w-[calc(100%-2rem)] max-w-md rounded-lg bg-white'}
    >
      {children}
    </dialog>
  )
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Хаах" className="grid size-12 shrink-0 place-items-center rounded-md text-ink hover:bg-sky">
      <svg viewBox="0 0 20 20" className="size-5" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="m4 4 12 12M16 4 4 16" /></svg>
    </button>
  )
}
