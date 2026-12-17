import { getCacheStore } from '../cache/cacheStore.js';
import { fetchOpenMeteoBundle } from '../clients/openMeteo.js';
import type { AirQualityBundle, ApiMeta, HourlyForecastPoint } from '../types/domain.js';
import { getCurrentLocalHourIso } from '../engine/recommendationEngine.js';
import { buildLocationKey } from '../utils/validation.js';

export interface BundleWithMeta {
  bundle: AirQualityBundle;
  meta: ApiMeta;
}

export async function getAirQualityBundle(lat: number, lon: number): Promise<BundleWithMeta> {
  const cache = getCacheStore();
  const locationKey = buildLocationKey(lat, lon);
  const cached = await cache.getLatest(locationKey);

  if (cached?.fresh) {
    return {
      bundle: cached.bundle,
      meta: {
        source: cached.bundle.source,
        data_type: 'model_forecast',
        aqi_methodology: 'US EPA AQI (Open-Meteo Model)',
        fetched_at: cached.bundle.fetched_at,
        cache_hit: true,
        stale: false,
      },
    };
  }

  try {
    const freshBundle = await fetchOpenMeteoBundle(lat, lon);
    await cache.put(freshBundle);
    return {
      bundle: freshBundle,
      meta: {
        source: freshBundle.source,
        data_type: 'model_forecast',
        aqi_methodology: 'US EPA AQI (Open-Meteo Model)',
        fetched_at: freshBundle.fetched_at,
        cache_hit: false,
        stale: false,
      },
    };
  } catch (err) {
    // Graceful stale-cache fallback if upstream API fails or times out
    if (cached?.bundle) {
      return {
        bundle: cached.bundle,
        meta: {
          source: cached.bundle.source,
          data_type: 'model_forecast',
          aqi_methodology: 'US EPA AQI (Open-Meteo Model)',
          fetched_at: cached.bundle.fetched_at,
          cache_hit: true,
          stale: true,
        },
      };
    }
    throw err;
  }
}

export function extractUpcomingHourly(bundle: AirQualityBundle, hours = 24): HourlyForecastPoint[] {
  const anchor = getCurrentLocalHourIso(bundle.utc_offset_seconds);
  return bundle.hourly.filter((pt) => pt.time >= anchor).slice(0, hours);
}

export function computeForecastTrend(points: HourlyForecastPoint[]): 'Rising' | 'Falling' | 'Stable' | 'Unknown' {
  const valid = points.filter((p) => typeof p.pm2_5 === 'number' && Number.isFinite(p.pm2_5));
  if (valid.length < 4) return 'Unknown';

  const half = Math.floor(valid.length / 2);
  const firstAvg =
    valid.slice(0, half).reduce((sum, p) => sum + (p.pm2_5 as number), 0) / half;
  const secondAvg =
    valid.slice(half).reduce((sum, p) => sum + (p.pm2_5 as number), 0) / (valid.length - half);

  const delta = secondAvg - firstAvg;
  if (delta > 3) return 'Rising';
  if (delta < -3) return 'Falling';
  return 'Stable';
}
