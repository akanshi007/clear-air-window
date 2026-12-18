import { Compass, Droplets, Sun, Thermometer, Wind } from 'lucide-react';
import type { WeatherSnapshot } from '../../types/api';
import { formatMetric } from '../../utils/formatters';

function formatWindDirection(deg: number | null): string {
  if (deg === null || !Number.isFinite(deg)) return 'N/A';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return `${dirs[Math.round(deg / 45) % 8]} (${Math.round(deg)}°)`;
}

export function WeatherStrip({ weather }: { weather: WeatherSnapshot }) {
  const items = [
    {
      icon: Thermometer,
      label: 'Temperature',
      value: formatMetric(weather.temperature_2m, '°C'),
    },
    {
      icon: Droplets,
      label: 'Humidity',
      value: formatMetric(weather.relative_humidity_2m, '%', 0),
    },
    {
      icon: Wind,
      label: 'Wind Speed',
      value: formatMetric(weather.wind_speed_10m, 'km/h'),
    },
    {
      icon: Compass,
      label: 'Wind Direction',
      value: formatWindDirection(weather.wind_direction_10m),
    },
    {
      icon: Sun,
      label: 'UV Index',
      value:
        weather.uv_index !== undefined && weather.uv_index !== null && Number.isFinite(weather.uv_index)
          ? weather.uv_index.toFixed(1)
          : 'N/A',
    },
  ];

  return (
    <section
      aria-label="Current weather context"
      className="grid grid-cols-2 gap-3 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 shadow-[var(--card-shadow)] sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-y-3 sm:px-5 sm:py-4"
    >
      {items.map((item, idx) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className={`flex items-center gap-2.5 sm:pr-4 ${
              idx === items.length - 1 ? 'col-span-2 sm:col-span-1' : ''
            } ${
              idx < items.length - 1 ? 'sm:border-r sm:border-[var(--border-subtle)]' : ''
            }`}
          >
            <Icon className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <div className="flex flex-col gap-0.5 text-sm sm:flex-row sm:items-baseline sm:gap-1.5">
              <span className="text-[11px] text-[var(--text-muted)] sm:text-xs">{item.label}</span>
              <strong className="tabular-nums font-semibold text-[var(--text-primary)]">
                {item.value}
              </strong>
            </div>
          </div>
        );
      })}
    </section>
  );
}
