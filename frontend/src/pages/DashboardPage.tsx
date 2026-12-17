import { useEffect, useState } from 'react';
import { BellRing } from 'lucide-react';
import type { AirQualityResponseData } from '../types/api';
import { describePm25Relative, getAqiBadgeStyle } from '../utils/aqiLabels';
import { formatMetric, formatTimestampReadable } from '../utils/formatters';
import { PollutantCard } from '../components/PollutantCard';
import { AwsAlertsPanel } from '../components/AwsAlertsPanel';
import { EmptyState } from '../components/StatusStates';

interface DashboardPageProps {
  data: AirQualityResponseData | null;
  theme: 'dark' | 'light';
  onOpenBestWindow: () => void;
}

const THRESHOLD_STORAGE_KEY = 'clear_air_window_pm25_threshold_v1';

export function DashboardPage({ data, theme, onOpenBestWindow }: DashboardPageProps) {
  const [threshold, setThreshold] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(THRESHOLD_STORAGE_KEY));
      return Number.isFinite(saved) && saved >= 10 ? saved : 60;
    } catch {
      return 60;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(THRESHOLD_STORAGE_KEY, String(threshold));
    } catch {
      // ignore storage errors
    }
  }, [threshold]);

  if (!data) {
    return (
      <EmptyState
        title="No current air-quality data"
        description="Use Change Location above to pick a city, district, or village."
      />
    );
  }

  const { current, weather, location } = data;
  const badge = getAqiBadgeStyle(current.us_aqi_category.level, theme);
  const thresholdExceeded = current.pm2_5 !== null && current.pm2_5 > threshold;

  return (
    <div className="space-y-6">
      {/* Optional Threshold Alert Strip (Feature 9) */}
      <section
        aria-label="Personal PM2.5 threshold alert"
        className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-5 py-3 text-xs ${
          thresholdExceeded
            ? 'border-[var(--high-border)] bg-[var(--high-bg)] text-[var(--high-text)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
        }`}
      >
        <div className="flex items-center gap-2">
          <BellRing className="h-4 w-4 shrink-0" aria-hidden="true" />
          {thresholdExceeded ? (
            <span>
              <strong className="font-semibold">Threshold Alert:</strong> Current PM2.5 in{' '}
              {location.name} ({current.pm2_5?.toFixed(1)} µg/m³) exceeds your configured{' '}
              {threshold} µg/m³ limit.
            </span>
          ) : (
            <span>
              Current PM2.5 ({current.pm2_5 !== null ? `${current.pm2_5.toFixed(1)} µg/m³` : 'N/A'})
              is within your configured {threshold} µg/m³ alert threshold.
            </span>
          )}
        </div>

        <label className="flex items-center gap-2 font-medium">
          <span>Alert above:</span>
          <select
            aria-label="PM2.5 alert threshold"
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-2 py-1 text-xs text-[var(--text-primary)] focus:outline-none"
          >
            <option value={35}>35 µg/m³</option>
            <option value={60}>60 µg/m³</option>
            <option value={90}>90 µg/m³</option>
            <option value={120}>120 µg/m³</option>
          </select>
        </label>
      </section>

      <div className="grid items-stretch gap-6 lg:grid-cols-12">
        <section className="flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Current Snapshot · {location.lat.toFixed(2)}, {location.lon.toFixed(2)}
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                {location.name}
              </h2>
              <p className="max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
                {current.us_aqi_category.guidance}
              </p>
              <p className="pt-0.5 text-[11px] text-[var(--text-muted)]">
                Updated {formatTimestampReadable(current.measured_at)}
              </p>
            </div>

            <div className={`shrink-0 rounded-md border px-4 py-3.5 ${badge.bg} ${badge.border} ${badge.text}`}>
              <div className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${badge.dot}`} aria-hidden="true" />
                <span className="text-[10px] font-semibold uppercase tracking-wider">
                  US AQI · Open-Meteo
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-2.5">
                <span className="tabular-nums text-3xl font-semibold">
                  {current.us_aqi !== null ? Math.round(current.us_aqi) : 'N/A'}
                </span>
                <span className="text-xs font-semibold">{current.us_aqi_category.label}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3.5 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-4">
            <div className="rounded-md bg-[var(--bg-surface-alt)] px-3.5 py-3">
              <p className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">Temp</p>
              <p className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">
                {formatMetric(weather.temperature_2m, '°C')}
              </p>
            </div>
            <div className="rounded-md bg-[var(--bg-surface-alt)] px-3.5 py-3">
              <p className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">Humidity</p>
              <p className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">
                {formatMetric(weather.relative_humidity_2m, '%', 0)}
              </p>
            </div>
            <div className="rounded-md bg-[var(--bg-surface-alt)] px-3.5 py-3">
              <p className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">Wind</p>
              <p className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">
                {formatMetric(weather.wind_speed_10m, 'km/h')}
              </p>
            </div>
            <div className="rounded-md bg-[var(--bg-surface-alt)] px-3.5 py-3">
              <p className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">EU AQI</p>
              <p className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">
                {current.european_aqi !== null ? Math.round(current.european_aqi) : 'N/A'}
              </p>
            </div>
          </div>
        </section>

        <div className="flex flex-col justify-between gap-4 lg:col-span-5">
          <div className="grid flex-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <PollutantCard
              code="PM2.5"
              name="Fine Particulate Matter"
              value={current.pm2_5}
              unit="µg/m³"
              description={describePm25Relative(current.pm2_5)}
              highlight
            />
            <PollutantCard
              code="PM10"
              name="Coarse Particulate Matter"
              value={current.pm10}
              unit="µg/m³"
              description="Inhalable dust & aerosol particles"
              highlight
            />
          </div>

          <button
            type="button"
            onClick={onOpenBestWindow}
            className="w-full rounded-md bg-[var(--accent)] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            Open Cleaner Time Window Planner &rarr;
          </button>
        </div>
      </div>

      <section aria-label="Gaseous pollutants">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            Gaseous Pollutants
          </h3>
          <span className="text-[11px] text-[var(--text-secondary)]">
            Open-Meteo surface model · Indian NAQI is not approximated from PM2.5 alone
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <PollutantCard
            code="O3"
            name="Ozone"
            value={current.ozone}
            unit="µg/m³"
            description="Ground-level ozone"
          />
          <PollutantCard
            code="NO2"
            name="Nitrogen Dioxide"
            value={current.nitrogen_dioxide}
            unit="µg/m³"
            description="Traffic & combustion"
          />
          <PollutantCard
            code="SO2"
            name="Sulphur Dioxide"
            value={current.sulphur_dioxide}
            unit="µg/m³"
            description="Industrial & fuel tracer"
          />
          <PollutantCard
            code="CO"
            name="Carbon Monoxide"
            value={current.carbon_monoxide}
            unit="µg/m³"
            description="Incomplete combustion"
          />
        </div>
      </section>

      <AwsAlertsPanel location={location} defaultThreshold={threshold} />
    </div>
  );
}
