import { useEffect, useRef } from "react"
import { X } from "lucide-react"

type ConfirmDialogProps = {
  open: boolean
  title: string
  description?: string
  children?: React.ReactNode
  confirmLabel: string
  cancelLabel?: string
  confirmVariant?: "primary" | "danger"
  loading?: boolean
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  children,
  confirmLabel,
  cancelLabel = "Cancel",
  confirmVariant = "primary",
  loading = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const cancelBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const prevFocused = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    cancelBtnRef.current?.focus()

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener("keydown", handleKey)
      prevFocused?.focus()
    }
  }, [open, loading, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bf-dialog-title"
    >
      <div
        className="absolute inset-0 bg-[#10090b]/60 backdrop-blur-[2px]"
        onClick={() => {
          if (!loading) onClose()
        }}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        className="relative z-10 w-full max-w-[480px] rounded-2xl border border-[var(--bf-border)] bg-white p-6"
        style={{ boxShadow: "var(--bf-shadow-dialog)" }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="bf-dialog-title"
              className="text-[19px] font-semibold tracking-[-0.015em] text-[var(--bf-ink)]"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--bf-ink-muted)]">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-[var(--bf-ink-subtle)] hover:bg-[var(--bf-surface-tint)] hover:text-[var(--bf-ink)]"
          >
            <X size={18} />
          </button>
        </div>

        {children && <div className="mt-4">{children}</div>}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            ref={cancelBtnRef}
            type="button"
            className="bf-btn-secondary"
            onClick={onClose}
            disabled={loading}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="bf-btn-primary"
            style={
              confirmVariant === "danger"
                ? { backgroundColor: "#ba1a1a" }
                : undefined
            }
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Processing…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
