interface PollutantCardProps {
  name: string;
  code: string;
  value: number | null;
  unit: string;
  description: string;
}

export function PollutantCard({
  name,
  code,
  value,
  unit,
  description,
}: PollutantCardProps) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--text-secondary)]">{code}</span>
        <span className="text-xs text-[var(--text-muted)]">{unit}</span>
      </div>
      <p className="tabular-nums mt-2 text-2xl font-semibold text-[var(--text-primary)]">
        {value !== null && Number.isFinite(value) ? value.toFixed(1) : 'N/A'}
      </p>
      <p className="mt-1 text-xs text-[var(--text-secondary)]">
        {name} · {description}
      </p>
    </div>
  );
}
