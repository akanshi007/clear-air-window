import type { ApiMeta, LocationPoint, RecommendationsResponseData } from '../types/api';
import { formatDayTag, formatMetric, formatWindowRange } from '../utils/formatters';
import { EmptyState } from '../components/StatusStates';

interface BestWindowPageProps {
  location: LocationPoint;
  data: RecommendationsResponseData | null;
  meta: ApiMeta | null;
  duration: 1 | 2 | 3;
  onDurationChange: (duration: 1 | 2 | 3) => void;
  onViewForecast: () => void;
  onOpenChat: () => void;
}

export function BestWindowPage({
  data,
  meta,
  duration,
  onDurationChange,
  onViewForecast,
  onOpenChat,
}: BestWindowPageProps) {
  if (!data) {
    return (
      <EmptyState
        title="No forecast windows yet"
        description="Search or pick a city above to see the cleanest times to go outside."
      />
    );
  }

  const primary = data.recommendations[0];
  const alternatives = data.recommendations.slice(1);

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            Best time to go out in {data.location}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Next {data.evaluated_hours} hours compared
            {data.baseline_24h_avg_pm25 !== null && ` · Day avg PM2.5: ${data.baseline_24h_avg_pm25} µg/m³`}
            {meta?.stale ? ' · Offline fallback' : ''}
          </p>
        </div>

        <div
          className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-1"
          role="group"
          aria-label="Outing duration"
        >
          {([1, 2, 3] as const).map((hrs) => (
            <button
              key={hrs}
              type="button"
              onClick={() => onDurationChange(hrs)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                duration === hrs
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {hrs} {hrs === 1 ? 'hour' : 'hours'}
            </button>
          ))}
        </div>
      </section>

      {data.recommendations.length === 0 ? (
        <EmptyState
          title="Not enough complete hours"
          description="Try picking a shorter duration or check back shortly."
        />
      ) : (
        <>
          {primary && (
            <article className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--accent)]">
                  Top Pick · {primary.duration_hours}-hour window
                </span>
                <span>{formatDayTag(primary.start)}</span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <h3 className="tabular-nums text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
                  {formatWindowRange(primary.start, primary.end)}
                </h3>
                {primary.percent_better_than_avg > 0 && (
                  <span className="rounded-full bg-[var(--low-bg)] px-3 py-1 text-xs font-medium text-[var(--low-text)]">
                    {primary.percent_better_than_avg}% cleaner than average
                  </span>
                )}
              </div>

              <p className="mt-3 text-sm text-[var(--text-secondary)]">{primary.reason}</p>

              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[var(--border-subtle)] pt-4 text-sm">
                <div>
                  <span className="text-xs text-[var(--text-muted)]">Avg PM2.5</span>
                  <p className="tabular-nums mt-0.5 font-semibold text-[var(--text-primary)]">
                    {primary.average_pm25.toFixed(1)} µg/m³
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[var(--text-muted)]">Avg PM10</span>
                  <p className="tabular-nums mt-0.5 font-semibold text-[var(--text-primary)]">
                    {primary.average_pm10 !== null ? `${primary.average_pm10.toFixed(1)} µg/m³` : 'N/A'}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[var(--text-muted)]">Wind</span>
                  <p className="tabular-nums mt-0.5 font-semibold text-[var(--text-primary)]">
                    {formatMetric(primary.wind_speed_avg, 'km/h')}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs">
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="font-medium text-[var(--accent)] hover:underline"
                >
                  Ask AI about this window
                </button>
                <button
                  type="button"
                  onClick={onViewForecast}
                  className="font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
                >
                  View 24h chart &rarr;
                </button>
              </div>
            </article>
          )}

          {alternatives.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {alternatives.map((rec) => (
                <article
                  key={`${rec.rank}-${rec.start}`}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
                >
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                    <span>Option #{rec.rank}</span>
                    <span>{formatDayTag(rec.start)}</span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <h3 className="tabular-nums text-lg font-semibold text-[var(--text-primary)]">
                      {formatWindowRange(rec.start, rec.end)}
                    </h3>
                    <span className="tabular-nums text-sm font-medium text-[var(--accent)]">
                      {rec.average_pm25.toFixed(1)} µg/m³
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[var(--text-secondary)]">{rec.reason}</p>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      <p className="px-1 text-xs text-[var(--text-muted)]">{data.disclaimer}</p>
    </div>
  );
}
