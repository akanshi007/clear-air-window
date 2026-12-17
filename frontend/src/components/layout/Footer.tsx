import { Link } from 'react-router-dom';
import { Wind } from 'lucide-react';
import { useAppContext } from '../../contexts/AppContext';
import { AwsStatusBar } from '../AwsStatusBar';
import { formatTimestampReadable } from '../../utils/formatters';

export function Footer() {
  const { meta, theme } = useAppContext();

  return (
    <footer
      style={{ background: 'var(--footer-bg)' }}
      className="mt-16 text-[var(--footer-text)]"
    >
      <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <div className="flex items-center gap-2.5 text-white">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-white/10 text-[#A8E6CF]">
                <Wind className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base font-bold">
                Clear Air Window
                {theme === 'festive' ? ' · Winter & Christmas' : ''}
              </span>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-slate-300">
              Understand the air. Explore the trends. Find your cleaner window. Built for everyday outdoor decisions across Indian cities using Open-Meteo model forecasts and AWS serverless architecture.
            </p>
            <p className="text-[11px] text-slate-400">
              Disclaimer: Comparative forecast rankings help identify lower-pollution periods and are not a guarantee of medically safe outdoor air.
            </p>
          </div>

          <div className="space-y-2 text-xs md:col-span-3">
            <h2 className="font-semibold text-white">Navigation &amp; Methodology</h2>
            <ul className="space-y-1.5 text-slate-300">
              <li><Link to="/" className="hover:text-[#A8E6CF]">Overview</Link></li>
              <li><Link to="/best-time" className="hover:text-[#A8E6CF]">Best Time Engine</Link></li>
              <li><Link to="/forecast" className="hover:text-[#A8E6CF]">Hourly Forecast</Link></li>
              <li><Link to="/history" className="hover:text-[#A8E6CF]">Historical Trends</Link></li>
              <li><Link to="/assistant" className="hover:text-[#A8E6CF]">Multilingual Voice AI</Link></li>
            </ul>
          </div>

          <div className="space-y-2 text-xs md:col-span-4">
            <h2 className="font-semibold text-white">Data Sources &amp; Project</h2>
            <ul className="space-y-1.5 text-slate-300">
              <li>Air Quality &amp; Weather: Open-Meteo APIs (US EPA AQI)</li>
              <li>Map Tiles &amp; Reverse Geocoding: OpenStreetMap &amp; Nominatim</li>
              <li>Optional Station Overlay: CPCB / data.gov.in</li>
              <li>
                <a
                  href="https://github.com/hiteshkumar8788-del/clear-air-window"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#A8E6CF] hover:underline"
                >
                  GitHub Repository
                </a>
              </li>
              <li className="pt-1">
                <AwsStatusBar darkSurface />
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-[11px] text-slate-400">
          <span>Clear Air Window · Winter Hacks 2026</span>
          {meta && (
            <span>
              {meta.source} · {meta.aqi_methodology || 'US EPA AQI'} · Updated{' '}
              {formatTimestampReadable(meta.fetched_at)}
            </span>
          )}
        </div>
      </div>
    </footer>
  );
}
