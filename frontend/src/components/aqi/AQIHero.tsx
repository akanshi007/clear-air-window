import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Clock, MessageCircle } from 'lucide-react';
import { useAppContext } from '../../contexts/AppContext';
import type { AirQualityResponseData, ApiMeta } from '../../types/api';
import { getAqiGaugeColor } from '../../utils/aqiLabels';
import { formatTimestampReadable } from '../../utils/formatters';
import { AqiCharacter } from './AqiCharacter';
import { AQIGauge } from './AQIGauge';

interface AQIHeroProps {
  data: AirQualityResponseData;
  meta: ApiMeta | null;
}

export function AQIHero({ data, meta }: AQIHeroProps) {
  const { theme } = useAppContext();
  const { current, location } = data;
  const indicatorColor = getAqiGaugeColor(current.us_aqi_category.level);

  return (
    <motion.section
      aria-label="Current air quality summary"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      style={{ background: 'var(--hero-gradient)' }}
      className="overflow-hidden rounded-[24px] p-6 text-white shadow-sm sm:p-8 lg:p-10"
    >
      <div className="grid items-center gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="font-semibold uppercase tracking-widest text-[#A8E6CF]">
              Current Air Quality
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
              US AQI · Open-Meteo Model
            </span>
          </div>

          <div className="flex flex-wrap items-baseline gap-4">
            <span className="tabular-nums text-6xl font-bold tracking-tight sm:text-7xl lg:text-[80px] lg:leading-none">
              {current.us_aqi !== null ? Math.round(current.us_aqi) : 'N/A'}
            </span>
            <span
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-sm font-semibold text-white"
              style={{ backgroundColor: indicatorColor }}
            >
              {current.us_aqi_category.label}
            </span>
          </div>

          <p className="max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
            {current.us_aqi_category.guidance}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#A8E6CF]" aria-hidden="true" />
              Reading: {formatTimestampReadable(current.measured_at)}
            </span>
            <span>·</span>
            <span>
              {location.name} ({meta?.stale ? 'Cached fallback' : meta?.cache_hit ? 'Cached' : 'Live fetch'})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/best-time"
              className="inline-flex items-center gap-2 rounded-[12px] bg-[#A8E6CF] px-4 py-2.5 text-xs font-semibold text-[#101D2B] transition hover:bg-[#95dec3]"
            >
              Find Cleaner Window
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              to="/assistant"
              className="inline-flex items-center gap-2 rounded-[12px] border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/15"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[#A8E6CF]" aria-hidden="true" />
              Ask Voice &amp; Text AI
            </Link>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center gap-6 sm:flex-row lg:col-span-6 lg:justify-end">
          <AqiCharacter
            level={current.us_aqi_category.level}
            aqi={current.us_aqi}
            theme={theme}
          />
          <AQIGauge aqi={current.us_aqi} category={current.us_aqi_category} />
        </div>
      </div>
    </motion.section>
  );
}
