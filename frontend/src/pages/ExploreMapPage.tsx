import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { fetchCityComparisons, fetchIndiaHierarchy } from '../services/apiClient';
import type {
  CityComparisonItem,
  CpcbStationReading,
  LocationPoint,
  SavedLocation,
} from '../types/api';
import { getAqiBadgeStyle } from '../utils/aqiLabels';
import { formatTimestampReadable } from '../utils/formatters';
import { ErrorBanner, LoadingSkeleton } from '../components/StatusStates';

interface ExploreMapPageProps {
  currentLocation: LocationPoint;
  savedLocations: SavedLocation[];
  cpcbStations: CpcbStationReading[];
  theme: 'dark' | 'light';
  onSelectLocation: (loc: LocationPoint) => void;
}

export function ExploreMapPage({
  currentLocation,
  savedLocations,
  cpcbStations,
  theme,
  onSelectLocation,
}: ExploreMapPageProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [comparisons, setComparisons] = useState<CityComparisonItem[]>([]);
  const [compareMode, setCompareMode] = useState<'local' | 'national'>('local');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadComparisons(mode: 'local' | 'national' = compareMode) {
    setLoading(true);
    setError(null);
    try {
      if (mode === 'national') {
        const res = await fetchCityComparisons();
        setComparisons(res.data.comparisons);
        return;
      }

      const targets: LocationPoint[] = [currentLocation];

      try {
        const hierarchy = await fetchIndiaHierarchy();
        const matchingState = hierarchy.states.find((s) =>
          currentLocation.admin1?.toLowerCase().includes(s.state.toLowerCase())
        );
        if (matchingState) {
          for (const place of matchingState.places) {
            const exists = targets.some(
              (t) => t.lat.toFixed(2) === place.lat.toFixed(2) && t.lon.toFixed(2) === place.lon.toFixed(2)
            );
            if (!exists && targets.length < 5) {
              targets.push(place);
            }
          }
        }
      } catch {
        // Fallback to saved places
      }

      for (const s of savedLocations) {
        const exists = targets.some(
          (t) => t.lat.toFixed(2) === s.lat.toFixed(2) && t.lon.toFixed(2) === s.lon.toFixed(2)
        );
        if (!exists && targets.length < 4) {
          targets.push(s);
        }
      }

      const res = await fetchCityComparisons(targets);
      setComparisons(res.data.comparisons);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load regional comparison.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadComparisons(compareMode);
  }, [currentLocation.lat, currentLocation.lon, currentLocation.name, currentLocation.admin1, compareMode]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [currentLocation.lat, currentLocation.lon],
      zoom: 11,
      minZoom: 6,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layerGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    map.setView([currentLocation.lat, currentLocation.lon], 11, { animate: true });

    for (const city of comparisons) {
      const isActive =
        city.lat.toFixed(2) === currentLocation.lat.toFixed(2) &&
        city.lon.toFixed(2) === currentLocation.lon.toFixed(2);

      const marker = L.circleMarker([city.lat, city.lon], {
        radius: isActive ? 10 : 7,
        color: isActive ? (theme === 'dark' ? '#38BDF8' : '#14534A') : '#7B90AD',
        weight: isActive ? 3 : 2,
        fillColor: isActive ? '#38BDF8' : '#A4B5CC',
        fillOpacity: 0.85,
      });

      marker.bindPopup(
        `<div style="min-width:170px">
          <strong>${city.name}</strong><br/>
          <span style="font-size:11px;opacity:0.75">Model Forecast (Open-Meteo)</span><br/>
          PM2.5: <strong>${city.current.pm2_5 !== null ? city.current.pm2_5.toFixed(1) : 'N/A'} µg/m³</strong><br/>
          US AQI: <strong>${city.current.us_aqi !== null ? Math.round(city.current.us_aqi) : 'N/A'}</strong> (${city.current.us_aqi_category.label})
        </div>`
      );
      marker.addTo(layer);
    }

    for (const st of cpcbStations) {
      const stMarker = L.circleMarker([st.latitude, st.longitude], {
        radius: 6,
        color: '#1D7A46',
        weight: 2,
        fillColor: '#34D399',
        fillOpacity: 0.9,
      });
      stMarker.bindPopup(
        `<div style="min-width:180px">
          <strong>${st.station_name}</strong><br/>
          <span style="font-size:11px;color:#34D399">Station Observation (CPCB)</span><br/>
          ${st.pollutant_id}: <strong>${st.pollutant_avg ?? 'N/A'}</strong><br/>
          <span style="font-size:11px;opacity:0.75">${st.city}, ${st.state}</span>
        </div>`
      );
      stMarker.addTo(layer);
    }
  }, [currentLocation, comparisons, cpcbStations, theme]);

  return (
    <div className="grid items-start gap-5 lg:grid-cols-12">
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-6">
        <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Local Area — {currentLocation.name}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Zoomed to {currentLocation.admin1 ? `${currentLocation.admin1}, ` : ''}India
            </p>
          </div>
          <span className="text-[11px] text-[var(--text-secondary)]">
            CPCB: {cpcbStations.length > 0 ? cpcbStations.length : 'Optional (unconfigured)'}
          </span>
        </div>

        <div
          ref={mapContainerRef}
          className="h-80 w-full overflow-hidden rounded-md border border-[var(--border-strong)] lg:h-[380px]"
          aria-label="Focused local area air quality map"
        />
      </section>

      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-6">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 id="comparison-table-heading" className="text-base font-semibold text-[var(--text-primary)]">
              {compareMode === 'local' ? 'Nearby & State Comparison' : 'Major Indian Cities Comparison'}
            </h3>
            <span className="text-[11px] text-[var(--text-secondary)]">Open-Meteo Model</span>
          </div>
          <div className="inline-flex rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setCompareMode('local')}
              className={`rounded px-2.5 py-1 font-medium ${
                compareMode === 'local'
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Local / State
            </button>
            <button
              type="button"
              onClick={() => setCompareMode('national')}
              className={`rounded px-2.5 py-1 font-medium ${
                compareMode === 'national'
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Indian Metros
            </button>
          </div>
        </div>

        {loading && <LoadingSkeleton />}
        {error && <ErrorBanner message={error} onRetry={() => void loadComparisons(compareMode)} />}

        {!loading && !error && comparisons.length > 0 && (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="comparison-table-heading"
            className="overflow-x-auto"
          >
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <caption className="sr-only">
                Air quality comparison across selected Indian cities and localities
              </caption>
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                  <th scope="col" className="py-2.5 pr-3">Locality</th>
                  <th scope="col" className="py-2.5 pr-3">US AQI</th>
                  <th scope="col" className="py-2.5 pr-3">PM2.5</th>
                  <th scope="col" className="py-2.5 pr-3">PM10</th>
                  <th scope="col" className="py-2.5 pr-3">Trend</th>
                  <th scope="col" className="py-2.5 text-right">Pick</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {comparisons.map((city) => {
                  const badge = getAqiBadgeStyle(city.current.us_aqi_category.level, theme);
                  const isCurrent =
                    city.lat.toFixed(2) === currentLocation.lat.toFixed(2) &&
                    city.lon.toFixed(2) === currentLocation.lon.toFixed(2);
                  return (
                    <tr
                      key={`${city.name}-${city.lat}`}
                      style={isCurrent ? { backgroundColor: 'var(--row-highlight)' } : undefined}
                    >
                      <th scope="row" className="py-3 pr-3 font-normal">
                        <div className="font-medium text-[var(--text-primary)]">{city.name}</div>
                        <div className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                          {formatTimestampReadable(city.fetched_at)}
                        </div>
                      </th>
                      <td className="py-3 pr-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium ${badge.bg} ${badge.border} ${badge.text}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} aria-hidden="true" />
                          {city.current.us_aqi !== null ? Math.round(city.current.us_aqi) : 'N/A'} ·{' '}
                          {city.current.us_aqi_category.label}
                        </span>
                      </td>
                      <td className="tabular-nums py-3 pr-3 font-semibold text-[var(--text-primary)]">
                        {city.current.pm2_5 !== null ? `${city.current.pm2_5.toFixed(1)}` : 'N/A'}
                      </td>
                      <td className="tabular-nums py-3 pr-3 text-[var(--text-secondary)]">
                        {city.current.pm10 !== null ? `${city.current.pm10.toFixed(1)}` : 'N/A'}
                      </td>
                      <td className="py-3 pr-3 text-xs text-[var(--text-secondary)]">{city.trend}</td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectLocation({
                              name: city.name,
                              admin1: compareMode === 'local' ? currentLocation.admin1 : undefined,
                              country: 'India',
                              lat: city.lat,
                              lon: city.lon,
                              timezone: city.timezone,
                            })
                          }
                          disabled={isCurrent}
                          className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] disabled:opacity-50"
                        >
                          {isCurrent ? 'Active' : 'Select'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
