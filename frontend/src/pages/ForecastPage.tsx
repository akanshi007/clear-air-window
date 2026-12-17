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
import type { AppTheme } from '../utils/aqiLabels';
import { formatDayTag, formatHourLabel, formatShortHour } from '../utils/formatters';
import { EmptyState } from '../components/StatusStates';

interface ForecastPageProps {
  location: LocationPoint;
  data: ForecastResponseData | null;
  theme: AppTheme;
}

type PollutantSeries = 'pm2_5' | 'pm10' | 'us_aqi';

function getSeriesMeta(theme: AppTheme): Record<
  PollutantSeries,
  { label: string; unit: string; stroke: string; fill: string }
> {
  if (theme === 'winter') {
    return {
      pm2_5: { label: 'PM2.5', unit: 'µg/m³', stroke: '#0369a1', fill: '#bae6fd' },
      pm10: { label: 'PM10', unit: 'µg/m³', stroke: '#1d4ed8', fill: '#dbeafe' },
      us_aqi: { label: 'US AQI', unit: 'index', stroke: '#0e7490', fill: '#cffafe' },
    };
  }
  if (theme === 'christmas') {
    return {
      pm2_5: { label: 'PM2.5', unit: 'µg/m³', stroke: '#166534', fill: '#dcfce7' },
      pm10: { label: 'PM10', unit: 'µg/m³', stroke: '#b91c1c', fill: '#fee2e2' },
      us_aqi: { label: 'US AQI', unit: 'index', stroke: '#b45309', fill: '#fef3c7' },
    };
  }
  if (theme === 'light') {
    return {
      pm2_5: { label: 'PM2.5', unit: 'µg/m³', stroke: '#0f766e', fill: '#ccfbf1' },
      pm10: { label: 'PM10', unit: 'µg/m³', stroke: '#4f46e5', fill: '#e0e7ff' },
      us_aqi: { label: 'US AQI', unit: 'index', stroke: '#b45309', fill: '#fef3c7' },
    };
  }
  return {
    pm2_5: { label: 'PM2.5', unit: 'µg/m³', stroke: '#2dd4bf', fill: '#134e4a' },
    pm10: { label: 'PM10', unit: 'µg/m³', stroke: '#818cf8', fill: '#312e81' },
    us_aqi: { label: 'US AQI', unit: 'index', stroke: '#fbbf24', fill: '#451a03' },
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
        title="No forecast available"
        description="Hourly forecast points could not be loaded for this city."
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
    <div className="space-y-5">
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              24-Hour Forecast · {data.location.name}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Trend: <strong className="text-[var(--text-primary)]">{data.trend}</strong>
              {minPm25 !== null && maxPm25 !== null && (
                <> · PM2.5 range {minPm25.toFixed(1)}–{maxPm25.toFixed(1)} µg/m³</>
              )}
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-1">
            {(['pm2_5', 'pm10', 'us_aqi'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setSeries(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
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

        <div className="mt-5 h-64 w-full">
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
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(val: number) => [`${val} ${meta.unit}`, meta.label]}
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.fullHour ? `${payload[0].payload.fullHour}` : ''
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

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs">
          <p className="text-[var(--text-secondary)]">
            {data.trend_analysis?.summary || 'Hover over the chart to inspect each hour.'}
          </p>
          <button
            type="button"
            onClick={() => setShowHourlyGrid((prev) => !prev)}
            className="font-medium text-[var(--accent)] hover:underline"
          >
            {showHourlyGrid ? 'Hide hourly breakdown' : 'Show hourly breakdown'}
          </button>
        </div>
      </section>

      {showHourlyGrid && (
        <section aria-label="Hourly values" className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {data.hourly.map((pt) => (
            <div
              key={pt.time}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
            >
              <span className="tabular-nums text-xs text-[var(--text-secondary)]">
                {formatShortHour(pt.time)}
              </span>
              <p className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">
                {pt.pm2_5 !== null ? `${pt.pm2_5.toFixed(1)}` : 'N/A'}{' '}
                <span className="text-xs font-normal text-[var(--text-muted)]">µg/m³</span>
              </p>
            </div>
          ))}
        </section>
      )}

      <section
        aria-label="Past 7 days air quality"
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Past 7 Days · {location.name}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {history
                ? history.comparison_note
                : historyLoading
                  ? 'Loading past 7 days...'
                  : 'Historical data unavailable.'}
            </p>
          </div>
          <span className="text-xs text-[var(--text-muted)]">Historical model estimate</span>
        </div>

        {history && history.daily_averages.length > 0 && (
          <div className="mt-4 h-52 w-full">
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
                    borderRadius: '8px',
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
