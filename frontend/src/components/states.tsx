import { AlertCircle, Inbox } from "lucide-react"

export function LoadingCards({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="bf-card animate-pulse p-5"
        >
          <div className="flex items-center justify-between">
            <div className="h-6 w-16 rounded-full bg-[var(--bf-surface-soft)]" />
            <div className="h-6 w-11 rounded-lg bg-[var(--bf-surface-soft)]" />
          </div>
          <div className="mt-4 h-5 w-2/3 rounded bg-[var(--bf-surface-soft)]" />
          <div className="mt-2 h-4 w-1/2 rounded bg-[var(--bf-surface-tint)]" />
          <div className="mt-5 h-9 w-full rounded-lg bg-[var(--bf-surface-tint)]" />
        </div>
      ))}
    </div>
  )
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string
  description: string
  action?: React.ReactNode
  icon?: React.ReactNode
}) {
  return (
    <div className="bf-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--bf-surface-tint)] text-[var(--bf-oxblood)]">
        {icon ?? <Inbox size={20} />}
      </div>
      <h3 className="mt-4 text-[16px] font-semibold text-[var(--bf-ink)]">{title}</h3>
      <p className="mt-1.5 max-w-[420px] text-[14px] leading-relaxed text-[var(--bf-ink-muted)]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--bf-danger-border)] bg-[var(--bf-danger-bg)] px-4 py-3 text-[14px] text-[var(--bf-danger-text)]"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle size={18} className="mt-0.5 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg border border-[var(--bf-danger-border)] bg-white px-3 py-1.5 text-[13px] font-semibold text-[var(--bf-danger-text)] hover:bg-[#fff5f5]"
        >
          Try again
        </button>
      )}
    </div>
  )
}
