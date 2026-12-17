import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchHistory } from '../services/apiClient';
import type { ForecastResponseData, HistoricalTrendsData, LocationPoint } from '../types/api';
import { formatDayTag, formatHourLabel, formatShortHour } from '../utils/formatters';
import { EmptyState } from '../components/StatusStates';

interface ForecastPageProps {
  location: LocationPoint;
  data: ForecastResponseData | null;
  theme: 'dark' | 'light';
}

type PollutantSeries = 'pm2_5' | 'pm10' | 'us_aqi';

function getSeriesMeta(theme: 'dark' | 'light'): Record<
  PollutantSeries,
  { label: string; unit: string; stroke: string; fill: string }
> {
  if (theme === 'light') {
    return {
      pm2_5: { label: 'PM2.5', unit: 'µg/m³', stroke: '#14534A', fill: '#CFE3DC' },
      pm10: { label: 'PM10', unit: 'µg/m³', stroke: '#5C4B99', fill: '#DED9EE' },
      us_aqi: { label: 'US AQI', unit: 'index', stroke: '#9A6700', fill: '#EFE1BC' },
    };
  }
  return {
    pm2_5: { label: 'PM2.5', unit: 'µg/m³', stroke: '#38BDF8', fill: '#163D5E' },
    pm10: { label: 'PM10', unit: 'µg/m³', stroke: '#A78BFA', fill: '#2B2347' },
    us_aqi: { label: 'US AQI', unit: 'index', stroke: '#FACC15', fill: '#3B2F15' },
  };
}

export function ForecastPage({ location, data, theme }: ForecastPageProps) {
  const [series, setSeries] = useState<PollutantSeries>('pm2_5');
  const [showHourlyGrid, setShowHourlyGrid] = useState(false);
  const [history, setHistory] = useState<HistoricalTrendsData | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setHistoryLoading(true);
    fetchHistory(location.lat, location.lon, location.name, 7)
      .then((res) => {
        if (active) setHistory(res.data);
      })
      .catch(() => {
        if (active) setHistory(null);
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [location.lat, location.lon, location.name]);

  if (!data || data.hourly.length === 0) {
    return (
      <EmptyState
        title="No hourly forecast available"
        description="Hourly forecast points could not be loaded for this locality."
      />
    );
  }

  const seriesMap = getSeriesMeta(theme);
  const meta = seriesMap[series];
  const chartData = data.hourly.map((pt) => ({
    ...pt,
    hourLabel: formatShortHour(pt.time),
    fullHour: formatHourLabel(pt.time),
  }));

  const pm25Values = data.hourly
    .map((p) => p.pm2_5)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const minPm25 = pm25Values.length > 0 ? Math.min(...pm25Values) : null;
  const maxPm25 = pm25Values.length > 0 ? Math.max(...pm25Values) : null;

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              24-Hour Trajectory — {data.location.name}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Next {data.hours} hours · Trend:{' '}
              <strong className="text-[var(--text-primary)]">{data.trend}</strong>
              {minPm25 !== null && maxPm25 !== null && (
                <>
                  {' '}
                  · Range:{' '}
                  <strong className="tabular-nums text-[var(--low-text)]">{minPm25.toFixed(1)}</strong>
                  {' – '}
                  <strong className="tabular-nums text-[var(--high-text)]">{maxPm25.toFixed(1)}</strong> µg/m³
                </>
              )}
            </p>
          </div>

          <div className="inline-flex rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] p-0.5">
            {(['pm2_5', 'pm10', 'us_aqi'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setSeries(key)}
                className={`rounded px-3.5 py-1.5 text-xs font-medium transition ${
                  series === key
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {seriesMap[key].label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis dataKey="hourLabel" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--chart-tooltip-bg)',
                  borderColor: 'var(--chart-tooltip-border)',
                  color: 'var(--text-primary)',
                  borderRadius: '6px',
                  fontSize: '12px',
                }}
                formatter={(val: number) => [`${val} ${meta.unit}`, meta.label]}
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.fullHour
                    ? `Time: ${payload[0].payload.fullHour}`
                    : ''
                }
              />
              <Area
                type="monotone"
                dataKey={series}
                stroke={meta.stroke}
                strokeWidth={2}
                fill={meta.fill}
                fillOpacity={0.55}
                connectNulls={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="space-y-0.5">
            {data.trend_analysis ? (
              <p className="text-xs text-[var(--text-primary)]">
                <strong className="font-semibold text-[var(--accent)]">Trend Insight:</strong>{' '}
                {data.trend_analysis.summary}
              </p>
            ) : (
              <span className="text-xs text-[var(--text-secondary)]">
                Hover the chart for exact hourly PM2.5, PM10, and US AQI readings.
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowHourlyGrid((prev) => !prev)}
            className="text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            {showHourlyGrid ? 'Hide 24-hour table' : 'Show 24-hour hourly cards'}
          </button>
        </div>
      </section>

      {showHourlyGrid && (
        <section aria-label="Hourly forecast breakdown">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {data.hourly.map((pt) => {
              const isLow = minPm25 !== null && pt.pm2_5 !== null && pt.pm2_5 <= minPm25 + 3;
              const isHigh = maxPm25 !== null && pt.pm2_5 !== null && pt.pm2_5 >= maxPm25 - 5;
              return (
                <div
                  key={pt.time}
                  className="rounded-md border p-4"
                  style={{
                    backgroundColor: isLow
                      ? 'var(--low-bg)'
                      : isHigh
                        ? 'var(--high-bg)'
                        : 'var(--bg-surface)',
                    borderColor: isLow
                      ? 'var(--low-border)'
                      : isHigh
                        ? 'var(--high-border)'
                        : 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="tabular-nums text-xs font-semibold text-[var(--text-primary)]">
                      {formatShortHour(pt.time)}
                    </span>
                    {isLow && (
                      <span className="text-[10px] font-semibold uppercase text-[var(--low-text)]">
                        Low
                      </span>
                    )}
                    {!isLow && isHigh && (
                      <span className="text-[10px] font-semibold uppercase text-[var(--high-text)]">
                        Peak
                      </span>
                    )}
                  </div>
                  <p className="tabular-nums mt-2 text-base font-semibold text-[var(--text-primary)]">
                    {pt.pm2_5 !== null ? `${pt.pm2_5.toFixed(1)}` : 'N/A'}{' '}
                    <span className="text-[11px] font-normal text-[var(--text-secondary)]">µg/m³</span>
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Feature 10: Historical Pollution Trends (stored/labelled separately from upcoming forecast) */}
      <section
        aria-label="7-day historical air quality trends"
        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              7-Day Historical Trends — {location.name}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {history
                ? `${history.comparison_note} Weekly trend: ${history.weekly_trend}.`
                : historyLoading
                  ? 'Loading 7-day historical model averages...'
                  : 'Historical model data unavailable.'}
            </p>
          </div>
          <span className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Historical Model Estimate (Open-Meteo)
          </span>
        </div>

        {history && history.daily_averages.length > 0 && (
          <div className="mt-5 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={history.daily_averages.map((d) => ({
                  ...d,
                  dayLabel: formatDayTag(`${d.date}T00:00`),
                }))}
                margin={{ top: 8, right: 16, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="dayLabel" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--chart-tooltip-bg)',
                    borderColor: 'var(--chart-tooltip-border)',
                    color: 'var(--text-primary)',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="avg_pm25"
                  name="Daily Avg PM2.5 (µg/m³)"
                  fill={seriesMap.pm2_5.stroke}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
