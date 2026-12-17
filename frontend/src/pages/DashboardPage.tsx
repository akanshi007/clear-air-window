import { useState } from 'react';
import { BellRing, ChevronDown, ChevronUp } from 'lucide-react';
import type { AirQualityResponseData } from '../types/api';
import { type AppTheme, describePm25Relative, getAqiBadgeStyle } from '../utils/aqiLabels';
import { formatMetric, formatTimestampReadable } from '../utils/formatters';
import { AwsAlertsPanel } from '../components/AwsAlertsPanel';
import { PollutantCard } from '../components/PollutantCard';
import { EmptyState } from '../components/StatusStates';

interface DashboardPageProps {
  data: AirQualityResponseData | null;
  theme: AppTheme;
  onOpenBestWindow: () => void;
}

export function DashboardPage({ data, theme, onOpenBestWindow }: DashboardPageProps) {
  const [showAlerts, setShowAlerts] = useState(false);

  if (!data) {
    return (
      <EmptyState
        title="No air quality data yet"
        description="Search or pick a city above to see live readings."
      />
    );
  }

  const { current, weather, location } = data;
  const badge = getAqiBadgeStyle(current.us_aqi_category.level, theme);

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">{location.name}</h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Updated {formatTimestampReadable(current.measured_at)}
            </p>
            <p className="mt-3 max-w-lg text-sm text-[var(--text-secondary)]">
              {current.us_aqi_category.guidance}
            </p>
          </div>

          <div className={`shrink-0 rounded-xl border px-4 py-3 ${badge.bg} ${badge.border} ${badge.text}`}>
            <div className="text-xs font-medium">US AQI</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="tabular-nums text-3xl font-semibold">
                {current.us_aqi !== null ? Math.round(current.us_aqi) : 'N/A'}
              </span>
              <span className="text-xs font-semibold">{current.us_aqi_category.label}</span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-4 text-sm">
          <div className="flex flex-wrap gap-6 text-[var(--text-secondary)]">
            <span>
              Temp: <strong className="text-[var(--text-primary)]">{formatMetric(weather.temperature_2m, '°C')}</strong>
            </span>
            <span>
              Humidity: <strong className="text-[var(--text-primary)]">{formatMetric(weather.relative_humidity_2m, '%', 0)}</strong>
            </span>
            <span>
              Wind: <strong className="text-[var(--text-primary)]">{formatMetric(weather.wind_speed_10m, 'km/h')}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenBestWindow}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            Find Best Time to Go Out
          </button>
        </div>
      </section>

      <section aria-label="Pollutant levels">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <PollutantCard
            code="PM2.5"
            name="Fine particles"
            value={current.pm2_5}
            unit="µg/m³"
            description={describePm25Relative(current.pm2_5)}
          />
          <PollutantCard
            code="PM10"
            name="Coarse particles"
            value={current.pm10}
            unit="µg/m³"
            description="Dust & smoke"
          />
          <PollutantCard
            code="O3"
            name="Ozone"
            value={current.ozone}
            unit="µg/m³"
            description="Ground-level"
          />
          <PollutantCard
            code="NO2"
            name="Nitrogen dioxide"
            value={current.nitrogen_dioxide}
            unit="µg/m³"
            description="Traffic & fuel"
          />
          <PollutantCard
            code="SO2"
            name="Sulphur dioxide"
            value={current.sulphur_dioxide}
            unit="µg/m³"
            description="Industrial"
          />
          <PollutantCard
            code="CO"
            name="Carbon monoxide"
            value={current.carbon_monoxide}
            unit="µg/m³"
            description="Combustion"
          />
        </div>
      </section>

      <div>
        <button
          type="button"
          onClick={() => setShowAlerts((prev) => !prev)}
          aria-expanded={showAlerts}
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)]"
        >
          <BellRing className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
          <span>Set Pollution Alert (Email / SNS)</span>
          {showAlerts ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        {showAlerts && (
          <div className="mt-3">
            <AwsAlertsPanel location={location} defaultThreshold={60} />
          </div>
        )}
      </div>
    </div>
  );
}
