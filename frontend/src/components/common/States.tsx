import { AlertTriangle, RefreshCw, WifiOff } from 'lucide-react'
import React from 'react'

export function SkeletonCard() {
  return (
    <div className="glass-card animate-pulse rounded-[24px] p-5">
      <div className="mb-3 h-6 w-2/3 rounded-lg bg-black/10 dark:bg-white/10" />
      <div className="mb-4 h-4 w-full rounded-lg bg-black/10 dark:bg-white/10" />
      <div className="h-36 w-full rounded-2xl bg-black/10 dark:bg-white/10" />
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode
  title: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <div className="glass-card flex flex-col items-center justify-center rounded-[24px] px-6 py-10 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#141413]/15 bg-[#FACC15] text-[#141413]">
        {icon}
      </div>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="text-muted mt-1 max-w-xs text-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  return (
    <div className="rounded-[24px] border-[1.5px] border-[#DC2626]/45 bg-[#DC2626]/10 p-5 text-[#991B1B] dark:border-[#F87171]/40 dark:bg-[#DC2626]/15 dark:text-[#FECACA]">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626] dark:text-[#F87171]" />
        <div className="flex-1">
          <h4 className="text-base font-bold">Could not load</h4>
          <p className="mt-0.5 text-sm opacity-90">{message}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-4 py-2 text-xs font-bold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export function OfflineBanner({ online }: { online: boolean }) {
  if (online) return null
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 border-b border-[#141413]/15 bg-[#FACC15] px-4 py-2 text-xs font-bold text-[#141413]"
    >
      <WifiOff className="h-3.5 w-3.5" />
      <span>Offline — cached notebook pages only</span>
    </div>
  )
}
