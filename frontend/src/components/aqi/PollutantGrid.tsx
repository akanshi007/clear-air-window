import type { CurrentAirQuality } from '../../types/api';
import { describePm25Relative } from '../../utils/aqiLabels';

export function PollutantGrid({ current }: { current: CurrentAirQuality }) {
  const primary = [
    {
      code: 'PM2.5',
      name: 'Fine Particulate Matter',
      value: current.pm2_5,
      unit: 'µg/m³',
      explanation: `${describePm25Relative(current.pm2_5)} — penetrates deep into lungs.`,
    },
    {
      code: 'PM10',
      name: 'Coarse Particulate Matter',
      value: current.pm10,
      unit: 'µg/m³',
      explanation: 'Inhalable dust, pollen, and roadside particles.',
    },
  ];

  const secondary = [
    { code: 'O3', name: 'Ozone', value: current.ozone, unit: 'µg/m³', desc: 'Ground-level photochemical ozone' },
    { code: 'NO2', name: 'Nitrogen Dioxide', value: current.nitrogen_dioxide, unit: 'µg/m³', desc: 'Traffic & fuel combustion' },
    { code: 'SO2', name: 'Sulphur Dioxide', value: current.sulphur_dioxide, unit: 'µg/m³', desc: 'Industrial & power emissions' },
    { code: 'CO', name: 'Carbon Monoxide', value: current.carbon_monoxide, unit: 'µg/m³', desc: 'Incomplete fuel burning' },
  ];

  return (
    <section
      aria-label="Major pollutants"
      className="space-y-6 py-1"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Major Pollutants
          </h2>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Live Open-Meteo surface concentrations contributing to current air quality.
          </p>
        </div>
        <span className="text-xs text-[var(--text-muted)]">
          US AQI reported directly · Indian NAQI is not approximated from PM2.5 alone
        </span>
      </div>

      {/* Primary Emphasis: PM2.5 & PM10 */}
      <div className="grid grid-cols-2 gap-3 md:gap-4">
        {primary.map((item) => (
          <div
            key={item.code}
            className="flex flex-col justify-between rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--card-shadow)] sm:p-6"
          >
            <div className="flex items-baseline justify-between gap-1.5">
              <div className="min-w-0">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                  {item.code}
                </span>
                <h3 className="truncate text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                  {item.name}
                </h3>
              </div>
              <span className="shrink-0 text-[11px] font-medium text-[var(--text-muted)] sm:text-xs">
                {item.unit}
              </span>
            </div>
            <p className="tabular-nums mt-3 text-3xl font-bold text-[var(--text-primary)] sm:mt-4 sm:text-4xl">
              {item.value !== null && Number.isFinite(item.value) ? item.value.toFixed(1) : 'N/A'}
            </p>
            <p className="mt-1.5 text-[11px] leading-snug text-[var(--text-secondary)] sm:mt-2 sm:text-xs">
              {item.explanation}
            </p>
          </div>
        ))}
      </div>

      {/* Secondary Pollutants: Bold crisp card container */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-4 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--card-shadow)] sm:gap-x-6 sm:p-5 lg:grid-cols-4">
        {secondary.map((item) => (
          <div key={item.code} className="space-y-1">
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-semibold text-[var(--text-secondary)]">{item.code} · {item.name}</span>
              <span className="text-[var(--text-muted)]">{item.unit}</span>
            </div>
            <p className="tabular-nums text-2xl font-bold text-[var(--text-primary)]">
              {item.value !== null && Number.isFinite(item.value) ? item.value.toFixed(1) : 'N/A'}
            </p>
            <p className="text-xs text-[var(--text-muted)]">{item.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
