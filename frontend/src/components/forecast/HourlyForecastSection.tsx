import { useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ForecastResponseData } from '../../types/api';
import { formatHourLabel, formatShortHour } from '../../utils/formatters';
import { EmptyState } from '../StatusStates';

interface HourlyForecastSectionProps {
  data: ForecastResponseData | null;
  defaultExpandedHourly?: boolean;
}

type ForecastHorizon = 12 | 24 | 48;
type SeriesMode = 'both' | 'pm2_5' | 'pm10' | 'us_aqi';

export function HourlyForecastSection({
  data,
  defaultExpandedHourly = false,
}: HourlyForecastSectionProps) {
  const [horizon, setHorizon] = useState<ForecastHorizon>(24);
  const [seriesMode, setSeriesMode] = useState<SeriesMode>('both');
  const [showCards, setShowCards] = useState(defaultExpandedHourly);

  if (!data || data.hourly.length === 0) {
    return (
      <EmptyState
        title="No hourly forecast available"
        description="Hourly forecast points could not be loaded for this location."
      />
    );
  }

  const maxAvailable = data.hourly.length;
  const availableHorizons: ForecastHorizon[] = ([12, 24, 48] as const).filter(
    (h) => h === 12 || maxAvailable >= h - 4
  );
  const activeHorizon = availableHorizons.includes(horizon) ? horizon : availableHorizons[0];
  const sliced = data.hourly.slice(0, activeHorizon);

  const chartData = sliced.map((pt) => ({
    ...pt,
    hourLabel: formatShortHour(pt.time),
    fullHour: formatHourLabel(pt.time),
  }));

  const currentMarker = chartData[0]?.hourLabel;

  return (
    <section aria-label="Hourly air quality forecast" className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            How will the air change?
          </h2>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            {data.trend_analysis?.summary ||
              `Predicted trend over the next ${sliced.length} hours: ${data.trend}.`}
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {/* Horizon Selector */}
          <div
            className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs"
            role="group"
            aria-label="Forecast time range"
          >
            {availableHorizons.map((hrs) => (
              <button
                key={hrs}
                type="button"
                onClick={() => setHorizon(hrs)}
                className={`min-h-[38px] flex-none whitespace-nowrap rounded-[8px] px-3 py-1.5 font-medium transition sm:min-h-0 ${
                  activeHorizon === hrs
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Next {hrs}h
              </button>
            ))}
          </div>

          {/* Pollutant Selector */}
          <div
            className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs"
            role="group"
            aria-label="Forecast pollutant metric"
          >
            {(
              [
                { id: 'both', label: 'PM2.5 + PM10' },
                { id: 'pm2_5', label: 'PM2.5' },
                { id: 'pm10', label: 'PM10' },
                { id: 'us_aqi', label: 'US AQI' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSeriesMode(opt.id)}
                className={`min-h-[38px] flex-none whitespace-nowrap rounded-[8px] px-2.5 py-1.5 font-medium transition sm:min-h-0 ${
                  seriesMode === opt.id
                    ? 'bg-[#101D2B] text-[#A8E6CF]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Wide Open Chart Surface */}
      <div className="rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--card-shadow)] sm:p-6">
        <div className="h-64 w-full sm:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 12, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis
                dataKey="hourLabel"
                minTickGap={22}
                tick={{ fontSize: 10, fill: 'var(--chart-axis)' }}
              />
              <YAxis tick={{ fontSize: 10, fill: 'var(--chart-axis)' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--chart-tooltip-bg)',
                  borderColor: 'var(--chart-tooltip-border)',
                  color: 'var(--text-primary)',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.fullHour ? `Hour: ${payload[0].payload.fullHour}` : ''
                }
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              {currentMarker && (
                <ReferenceLine
                  x={currentMarker}
                  stroke="var(--accent)"
                  strokeDasharray="4 4"
                  label={{ value: 'Now', position: 'top', fill: 'var(--accent)', fontSize: 10 }}
                />
              )}

              {(seriesMode === 'both' || seriesMode === 'pm2_5') && (
                <Line
                  type="monotone"
                  dataKey="pm2_5"
                  name="PM2.5 (µg/m³)"
                  stroke="#0f766e"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                  connectNulls={false}
                />
              )}
              {(seriesMode === 'both' || seriesMode === 'pm10') && (
                <Line
                  type="monotone"
                  dataKey="pm10"
                  name="PM10 (µg/m³)"
                  stroke="#F97316"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                  connectNulls={false}
                />
              )}
              {seriesMode === 'us_aqi' && (
                <Line
                  type="monotone"
                  dataKey="us_aqi"
                  name="US AQI"
                  stroke="#EAB308"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                  connectNulls={false}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
          <span>
            Model Forecast (Open-Meteo) · Showing next {sliced.length} upcoming hours for{' '}
            {data.location.name}
          </span>
          <button
            type="button"
            onClick={() => setShowCards((v) => !v)}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            {showCards ? 'Hide hourly breakdown' : 'Show hourly breakdown'}
          </button>
        </div>
      </div>

      {showCards && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {sliced.map((pt) => (
            <div
              key={pt.time}
              className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 shadow-sm"
            >
              <span className="tabular-nums text-xs text-[var(--text-muted)]">
                {formatShortHour(pt.time)}
              </span>
              <p className="tabular-nums mt-1 text-base font-bold text-[var(--text-primary)]">
                {pt.pm2_5 !== null ? `${pt.pm2_5.toFixed(1)}` : 'N/A'}{' '}
                <span className="text-xs font-normal text-[var(--text-muted)]">µg/m³</span>
              </p>
              <p className="tabular-nums text-[11px] text-[var(--text-secondary)]">
                PM10: {pt.pm10 !== null ? pt.pm10.toFixed(0) : 'N/A'} · AQI:{' '}
                {pt.us_aqi !== null ? Math.round(pt.us_aqi) : 'N/A'}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
