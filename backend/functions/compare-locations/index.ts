import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import {
  computeForecastTrend,
  extractUpcomingHourly,
  getAirQualityBundle,
} from '../../shared/services/airQualityService.js';
import { errorResponse, okResponse } from '../../shared/utils/response.js';
import { parseCoordinates, ValidationError } from '../../shared/utils/validation.js';

interface CompareTarget {
  name: string;
  lat: number;
  lon: number;
}

const DEFAULT_INDIAN_CITIES: CompareTarget[] = [
  { name: 'Kolkata', lat: 22.57, lon: 88.36 },
  { name: 'Delhi', lat: 28.61, lon: 77.21 },
  { name: 'Mumbai', lat: 19.08, lon: 72.88 },
  { name: 'Bengaluru', lat: 12.97, lon: 77.59 },
];

function parseCompareTargets(raw: string | undefined): CompareTarget[] {
  if (!raw || !raw.trim()) return DEFAULT_INDIAN_CITIES;

  const parts = raw
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5);

  if (parts.length === 0) return DEFAULT_INDIAN_CITIES;

  return parts.map((item, idx) => {
    // Format: "lat,lon" or "Name|lat,lon"
    const [maybeName, coordPart] = item.includes('|') ? item.split('|') : [undefined, item];
    const [latRaw, lonRaw] = (coordPart || '').split(',').map((s) => s.trim());
    if (!latRaw || !lonRaw) {
      throw new ValidationError(
        'INVALID_COMPARE_PARAM',
        'Each item in "locations" must follow "lat,lon" or "Name|lat,lon" separated by ";".'
      );
    }
    const { lat, lon } = parseCoordinates(latRaw, lonRaw);
    return {
      name: maybeName?.trim() || `City ${idx + 1} (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
      lat,
      lon,
    };
  });
}

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const query = event.queryStringParameters ?? {};
    const targets = parseCompareTargets(query.locations);

    const results = await Promise.all(
      targets.map(async (target) => {
        const { bundle, meta } = await getAirQualityBundle(target.lat, target.lon);
        const upcoming = extractUpcomingHourly(bundle, 24);
        return {
          name: target.name,
          lat: bundle.latitude,
          lon: bundle.longitude,
          timezone: bundle.timezone,
          current: bundle.current,
          weather: bundle.weather,
          trend: computeForecastTrend(upcoming),
          fetched_at: meta.fetched_at,
          cache_hit: meta.cache_hit,
          stale: meta.stale,
        };
      })
    );

    const anyStale = results.some((r) => r.stale);
    const allCached = results.every((r) => r.cache_hit);

    return okResponse(
      { comparisons: results },
      {
        source: 'Open-Meteo Air Quality & Weather APIs',
        data_type: 'model_forecast',
        aqi_methodology: 'US EPA AQI (Open-Meteo Model)',
        fetched_at: new Date().toISOString(),
        cache_hit: allCached,
        stale: anyStale,
      }
    );
  } catch (err) {
    return errorResponse(err);
  }
}
