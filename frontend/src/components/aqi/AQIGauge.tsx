import { motion } from 'framer-motion';
import type { UsAqiCategory } from '../../types/api';
import { getAqiGaugeColor } from '../../utils/aqiLabels';

interface AQIGaugeProps {
  aqi: number | null;
  category: UsAqiCategory;
}

export function AQIGauge({ aqi, category }: AQIGaugeProps) {
  const radius = 84;
  const stroke = 14;
  const size = 210;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  // Map US AQI (0..350+) smoothly around the circle
  const clampedRatio =
    aqi !== null && Number.isFinite(aqi) ? Math.min(Math.max(aqi / 350, 0.04), 1) : 0;
  const targetOffset = circumference * (1 - clampedRatio);
  const color = getAqiGaugeColor(category.level);

  return (
    <div
      className="relative flex items-center justify-center"
      role="img"
      aria-label={`US AQI gauge showing ${aqi !== null ? Math.round(aqi) : 'unavailable'}, category ${category.label}`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="max-w-full drop-shadow-sm"
      >
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="rgba(255, 255, 255, 0.14)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: targetOffset }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
          transform={`rotate(-90 ${center} ${center})`}
        />
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-300">
          US AQI
        </span>
        <span className="tabular-nums mt-0.5 text-5xl font-bold text-white">
          {aqi !== null ? Math.round(aqi) : 'N/A'}
        </span>
        <span
          className="mt-1.5 max-w-[130px] rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
          style={{ backgroundColor: color }}
        >
          {category.label}
        </span>
      </div>
    </div>
  );
}
