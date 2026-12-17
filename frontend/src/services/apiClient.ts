import type {
  AirQualityResponseData,
  ApiEnvelope,
  ApiMeta,
  CityComparisonItem,
  ForecastResponseData,
  LocationPoint,
  RecommendationsResponseData,
} from '../types/api';
import type { IndiaHierarchyResponse } from '../types/hierarchy';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '';

async function requestApi<T>(path: string): Promise<{ data: T; meta: ApiMeta }> {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
  });

  const json = (await res.json()) as ApiEnvelope<T>;
  if (!res.ok || !json.success || !json.data) {
    throw new Error(json.error?.message || `Request failed with status ${res.status}`);
  }

  return {
    data: json.data,
    meta: json.meta ?? {
      source: 'Open-Meteo',
      data_type: 'model_forecast',
      fetched_at: new Date().toISOString(),
      cache_hit: false,
      stale: false,
    },
  };
}

export function fetchAirQuality(lat: number, lon: number, name: string, includeStations = false) {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    name,
  });
  params.set('city', name);
  if (includeStations) params.set('includeStations', 'true');
  return requestApi<AirQualityResponseData>(`/api/air-quality?${params.toString()}`);
}

export function fetchForecast(lat: number, lon: number, name: string, hours = 24) {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    name,
    hours: String(hours),
  });
  return requestApi<ForecastResponseData>(`/api/forecast?${params.toString()}`);
}

export function fetchRecommendations(
  lat: number,
  lon: number,
  name: string,
  duration: 1 | 2 | 3
) {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    name,
    duration: String(duration),
  });
  return requestApi<RecommendationsResponseData>(`/api/recommendations?${params.toString()}`);
}

export async function searchCities(
  query: string,
  stateName?: string,
  countryCode = 'IN'
): Promise<LocationPoint[]> {
  const params = new URLSearchParams({ q: query, country: countryCode });
  if (stateName) params.set('state', stateName);
  const res = await requestApi<{ results: LocationPoint[] }>(`/api/locations/search?${params.toString()}`);
  return res.data.results;
}

export async function fetchIndiaHierarchy(): Promise<IndiaHierarchyResponse> {
  const res = await requestApi<IndiaHierarchyResponse>('/api/locations/search?mode=hierarchy');
  return res.data;
}

export async function reverseLookupLocation(lat: number, lon: number): Promise<LocationPoint> {
  const params = new URLSearchParams({ lat: String(lat), lon: String(lon) });
  const res = await requestApi<{ results: LocationPoint[] }>(`/api/locations/search?${params.toString()}`);
  return res.data.results[0] ?? { name: `Location (${lat.toFixed(2)}, ${lon.toFixed(2)})`, lat, lon };
}

export function fetchCityComparisons(locations?: LocationPoint[]) {
  const params = new URLSearchParams();
  if (locations && locations.length > 0) {
    params.set(
      'locations',
      locations.map((loc) => `${loc.name}|${loc.lat.toFixed(3)},${loc.lon.toFixed(3)}`).join(';')
    );
  }
  const qs = params.toString();
  return requestApi<{ comparisons: CityComparisonItem[] }>(
    `/api/locations/compare${qs ? `?${qs}` : ''}`
  );
}
