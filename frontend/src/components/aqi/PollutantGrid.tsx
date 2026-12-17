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
      className="space-y-6 rounded-2xl bg-[var(--bg-canvas)]/95 py-1"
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
      <div className="grid gap-4 md:grid-cols-2">
        {primary.map((item) => (
          <div
            key={item.code}
            className="flex flex-col justify-between rounded-[16px] bg-[var(--bg-surface)] p-6"
          >
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                  {item.code}
                </span>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">{item.name}</h3>
              </div>
              <span className="text-xs font-medium text-[var(--text-muted)]">{item.unit}</span>
            </div>
            <p className="tabular-nums mt-4 text-4xl font-bold text-[var(--text-primary)]">
              {item.value !== null && Number.isFinite(item.value) ? item.value.toFixed(1) : 'N/A'}
            </p>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">{item.explanation}</p>
          </div>
        ))}
      </div>

      {/* Secondary Pollutants: Open, lightweight grid without thick borders */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[var(--border-subtle)] pt-5 lg:grid-cols-4">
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
