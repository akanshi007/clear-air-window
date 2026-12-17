interface PollutantCardProps {
  name: string;
  code: string;
  value: number | null;
  unit: string;
  description: string;
  highlight?: boolean;
}

export function PollutantCard({
  name,
  code,
  value,
  unit,
  description,
  highlight = false,
}: PollutantCardProps) {
  return (
    <div
      className={`rounded-lg border bg-[var(--bg-surface)] p-4 sm:p-5 ${
        highlight
          ? 'border-[var(--accent-border)] border-l-4 border-l-[var(--accent)]'
          : 'border-[var(--border-subtle)]'
      }`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {code}
          </span>
          <h3 className="mt-0.5 text-sm font-medium text-[var(--text-primary)]">{name}</h3>
        </div>
        <span className="text-xs text-[var(--text-muted)]">{unit}</span>
      </div>
      <p className="tabular-nums mt-3.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
        {value !== null && Number.isFinite(value) ? value.toFixed(1) : 'N/A'}
      </p>
      <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{description}</p>
    </div>
  );
}
