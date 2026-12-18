import { AlertTriangle, RefreshCw } from 'lucide-react';
import type { ApiMeta } from '../types/api';
import { formatTimestampReadable } from '../utils/formatters';

export function LoadingSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading air-quality data">
      <div className="h-24 animate-pulse rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-36 animate-pulse rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        <div className="h-36 animate-pulse rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        <div className="h-36 animate-pulse rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </div>
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-3 rounded-lg border border-[var(--high-border)] bg-[var(--high-bg)] p-3.5 text-[var(--high-text)] sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold">Could not retrieve air-quality data</p>
          <p className="text-xs opacity-90">{message}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-rose-700 px-4 py-1.5 text-xs font-medium text-white hover:bg-rose-600"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        Retry
      </button>
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center">
      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="mt-1 text-xs text-[var(--text-secondary)]">{description}</p>
    </div>
  );
}

export function FreshnessMetaBar({ meta }: { meta: ApiMeta | null }) {
  if (!meta) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[var(--text-secondary)]">
      <div className="flex flex-wrap items-center gap-2">
        <span>
          Source: <strong className="font-medium text-[var(--text-primary)]">{meta.source}</strong>
        </span>
        {meta.aqi_methodology && <span>· {meta.aqi_methodology}</span>}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span>Updated {formatTimestampReadable(meta.fetched_at)}</span>
        <span className="text-[var(--border-strong)]">|</span>
        {meta.stale ? (
          <span className="font-medium text-[var(--note-label)]">Stale cache fallback</span>
        ) : meta.cache_hit ? (
          <span className="font-medium text-[var(--accent)]">Cached</span>
        ) : (
          <span className="font-medium text-[var(--accent)]">Live fetch</span>
        )}
      </div>
    </div>
  );
}
