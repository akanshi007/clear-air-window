import { useState } from 'react';
import type { ApiMeta, LocationPoint, RecommendationsResponseData } from '../types/api';
import { formatDayTag, formatMetric, formatWindowRange } from '../utils/formatters';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { PollutionAssistantPanel } from '../components/PollutionAssistantPanel';
import { EmptyState } from '../components/StatusStates';

interface BestWindowPageProps {
  location: LocationPoint;
  data: RecommendationsResponseData | null;
  meta: ApiMeta | null;
  duration: 1 | 2 | 3;
  onDurationChange: (duration: 1 | 2 | 3) => void;
  onViewForecast: () => void;
}

const ACTIVITY_PRESETS: Array<{ label: string; duration: 1 | 2 | 3 }> = [
  { label: 'Walk', duration: 1 },
  { label: 'Run', duration: 1 },
  { label: 'Cycle', duration: 2 },
  { label: 'Outdoor', duration: 3 },
];

export function BestWindowPage({
  location,
  data,
  meta,
  duration,
  onDurationChange,
  onViewForecast,
}: BestWindowPageProps) {
  const [selectedActivity, setSelectedActivity] = useState<string>('Cycle');

  if (!data) {
    return (
      <EmptyState
        title="No forecast windows available"
        description="Use Change Location above to pick your state and locality."
      />
    );
  }

  const primary = data.recommendations[0];
  const alternatives = data.recommendations.slice(1);

  return (
    <div className="space-y-6">
      {/* Clean Single-Row Header + Duration Control */}
      <section className="flex flex-col gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Best Forecast Windows · {data.location}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Comparing {duration}-hour slots across the next {data.evaluated_hours}h
            {data.baseline_24h_avg_pm25 !== null && (
              <>
                {' '}
                (24h avg:{' '}
                <strong className="tabular-nums font-semibold text-[var(--text-primary)]">
                  {data.baseline_24h_avg_pm25} µg/m³
                </strong>
                )
              </>
            )}
            {meta?.stale ? ' · Cached fallback' : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] p-0.5"
            role="group"
            aria-label="Select activity duration"
          >
            {([1, 2, 3] as const).map((hrs) => (
              <button
                key={hrs}
                type="button"
                onClick={() => onDurationChange(hrs)}
                className={`rounded px-3 py-1.5 text-xs font-semibold transition ${
                  duration === hrs
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {hrs}h
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] p-0.5">
            {ACTIVITY_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setSelectedActivity(preset.label);
                  onDurationChange(preset.duration);
                }}
                className={`rounded px-3 py-1.5 text-xs font-medium transition ${
                  selectedActivity === preset.label
                    ? 'bg-[var(--bg-surface)] font-semibold text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Airy 12-Column Grid */}
      {data.recommendations.length === 0 ? (
        <EmptyState
          title="Insufficient complete hours"
          description="Not enough consecutive forecast hours were available for the chosen duration."
        />
      ) : (
        <section
          aria-label="Recommended forecast time windows"
          className="grid items-stretch gap-6 lg:grid-cols-12"
        >
          {primary && (
            <article className="flex flex-col justify-between rounded-lg border border-[var(--accent-border)] border-l-4 border-l-[var(--accent)] bg-[var(--bg-surface)] p-6 lg:col-span-7">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold uppercase tracking-wider text-[var(--accent)]">
                    Best Window · {selectedActivity} ({primary.duration_hours}h)
                  </span>
                  <span className="text-[var(--text-secondary)]">{formatDayTag(primary.start)}</span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <h3 className="tabular-nums text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
                    {formatWindowRange(primary.start, primary.end)}
                  </h3>
                  {primary.percent_better_than_avg > 0 && (
                    <span className="rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]">
                      {primary.percent_better_than_avg}% lower PM2.5
                    </span>
                  )}
                </div>

                <div className="mt-6 grid grid-cols-3 gap-4 border-y border-[var(--border-subtle)] py-4">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                      Avg PM2.5
                    </span>
                    <p className="tabular-nums mt-1 text-xl font-semibold text-[var(--text-primary)]">
                      {primary.average_pm25.toFixed(1)}{' '}
                      <span className="text-xs font-normal text-[var(--text-secondary)]">µg/m³</span>
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                      Avg PM10
                    </span>
                    <p className="tabular-nums mt-1 text-xl font-semibold text-[var(--text-primary)]">
                      {primary.average_pm10 !== null ? (
                        <>
                          {primary.average_pm10.toFixed(1)}{' '}
                          <span className="text-xs font-normal text-[var(--text-secondary)]">µg/m³</span>
                        </>
                      ) : (
                        'N/A'
                      )}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                      Wind
                    </span>
                    <p className="tabular-nums mt-1 text-xl font-semibold text-[var(--text-primary)]">
                      {formatMetric(primary.wind_speed_avg, 'km/h')}
                    </p>
                  </div>
                </div>

                <p className="mt-5 text-sm leading-relaxed text-[var(--text-primary)]/90">
                  {primary.reason}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 text-xs">
                <span className="text-[var(--text-secondary)]">
                  {primary.precipitation_max !== null && primary.precipitation_max > 0.2
                    ? `Rain expected: ${primary.precipitation_max.toFixed(1)} mm/h`
                    : 'No significant rain forecast'}
                </span>
                <button
                  type="button"
                  onClick={onViewForecast}
                  className="font-semibold text-[var(--accent)] underline-offset-4 hover:underline"
                >
                  View 24h Forecast &rarr;
                </button>
              </div>
            </article>
          )}

          <div className="flex flex-col gap-5 lg:col-span-5">
            {alternatives.map((rec) => (
              <article
                key={`${rec.rank}-${rec.start}`}
                className="flex flex-1 flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span className="font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                      Alternative #{rec.rank}
                    </span>
                    <span>{formatDayTag(rec.start)}</span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="tabular-nums text-xl font-semibold text-[var(--text-primary)]">
                      {formatWindowRange(rec.start, rec.end)}
                    </h3>
                    <span className="tabular-nums text-sm font-semibold text-[var(--accent)]">
                      {rec.average_pm25.toFixed(1)} µg/m³
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {rec.reason}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <DisclaimerBanner disclaimer={data.disclaimer} limitations={data.limitations} />

      <PollutionAssistantPanel location={location} duration={duration} />
    </div>
  );
}
