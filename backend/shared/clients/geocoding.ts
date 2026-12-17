import { INDIA_STATES_AND_PLACES } from '../data/indiaLocations.js';
import type { LocationPoint } from '../types/domain.js';
import { fetchWithTimeout } from './openMeteo.js';

interface OpenMeteoGeoRaw {
  results?: Array<{
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    country_code?: string;
    admin1?: string;
    admin2?: string;
    admin3?: string;
    feature_code?: string;
    timezone?: string;
  }>;
}

interface NominatimReverseRaw {
  display_name?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    suburb?: string;
    county?: string;
    state_district?: string;
    state?: string;
    country?: string;
  };
}

interface NominatimSearchItem {
  name?: string;
  display_name?: string;
  lat: string;
  lon: string;
  addresstype?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    county?: string;
    state_district?: string;
    state?: string;
    country?: string;
    country_code?: string;
  };
}

const geoCache = new Map<string, { results: LocationPoint[]; expiresAt: number }>();

export interface SearchLocationsOptions {
  query: string;
  countryCode?: string;
  stateName?: string;
  limit?: number;
  global?: boolean;
}

function normalizeStateText(s?: string): string {
  return (s || '').toLowerCase().replace(/[^a-z]/g, '');
}

export async function searchLocations(
  queryOrOptions: string | SearchLocationsOptions,
  limitArg = 10
): Promise<LocationPoint[]> {
  const opts: SearchLocationsOptions =
    typeof queryOrOptions === 'string'
      ? { query: queryOrOptions, countryCode: 'IN', limit: limitArg }
      : queryOrOptions;

  const trimmed = opts.query.trim();
  if (trimmed.length < 2) return [];

  const limit = opts.limit ?? 10;
  const countryCode = opts.global ? '' : (opts.countryCode ?? 'IN').toUpperCase();
  const targetState = normalizeStateText(opts.stateName);

  const cacheKey = `${trimmed.toLowerCase()}_${countryCode || 'GLOBAL'}_${targetState}_${limit}`;
  const cached = geoCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.results;
  }

  const timeoutMs = Number(process.env.UPSTREAM_TIMEOUT_MS || 8000);

  // Check matching curated Indian state/city entries immediately
  const localMatches: LocationPoint[] = [];
  for (const st of INDIA_STATES_AND_PLACES) {
    if (targetState && normalizeStateText(st.state) !== targetState) continue;
    for (const p of st.places) {
      const pLower = p.name.toLowerCase();
      const qLower = trimmed.toLowerCase();
      if (opts.global ? pLower === qLower : pLower.includes(qLower)) {
        localMatches.push(p);
      }
    }
  }

  try {
    // Open-Meteo supports countryCode filtering; append state name when provided to narrow villages/districts
    const searchName = opts.stateName ? `${trimmed}` : trimmed;
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.searchParams.set('name', searchName);
    url.searchParams.set('count', '25');
    url.searchParams.set('language', 'en');
    url.searchParams.set('format', 'json');
    if (countryCode) {
      url.searchParams.set('countryCode', countryCode);
    }

    const raw = await fetchWithTimeout<OpenMeteoGeoRaw>(url.toString(), timeoutMs);
    const items = (raw.results || []).filter((item) =>
      countryCode ? (item.country_code || '').toUpperCase() === countryCode : true
    );

    const stateFiltered = targetState
      ? items.filter((item) => normalizeStateText(item.admin1).includes(targetState) || targetState.includes(normalizeStateText(item.admin1)))
      : items;

    const finalPool = stateFiltered.length > 0 ? stateFiltered : items;

    const mapped: LocationPoint[] = finalPool.map((item) => ({
      name: item.name,
      country: item.country || 'India',
      admin1: [item.admin2, item.admin1].filter(Boolean).join(', ') || item.admin1,
      lat: item.latitude,
      lon: item.longitude,
      timezone: item.timezone,
    }));

    // If Open-Meteo didn't return a match in the selected region, check Nominatim
    if (mapped.length === 0 && (opts.stateName || opts.global)) {
      const nomResults = await searchNominatimIndia(trimmed, opts.stateName, limit, opts.global);
      if (nomResults.length > 0) {
        geoCache.set(cacheKey, { results: nomResults, expiresAt: Date.now() + 3600_000 });
        return nomResults;
      }
    }

    const merged = dedupeLocations([...localMatches, ...mapped]).slice(0, limit);
    geoCache.set(cacheKey, { results: merged, expiresAt: Date.now() + 3600_000 });
    return merged;
  } catch {
    const nomResults = await searchNominatimIndia(trimmed, opts.stateName, limit, opts.global).catch(() => []);
    const merged = dedupeLocations([...localMatches, ...nomResults]).slice(0, limit);
    if (merged.length > 0) {
      geoCache.set(cacheKey, { results: merged, expiresAt: Date.now() + 3600_000 });
    }
    return merged;
  }
}

async function searchNominatimIndia(
  query: string,
  stateName?: string,
  limit = 8,
  isGlobal = false
): Promise<LocationPoint[]> {
  const q = isGlobal ? query : stateName ? `${query}, ${stateName}, India` : `${query}, India`;
  const nomUrl = new URL('https://nominatim.openstreetmap.org/search');
  nomUrl.searchParams.set('q', q);
  if (!isGlobal) {
    nomUrl.searchParams.set('countrycodes', 'in');
  }
  nomUrl.searchParams.set('format', 'jsonv2');
  nomUrl.searchParams.set('addressdetails', '1');
  nomUrl.searchParams.set('limit', String(limit));

  const nomItems = await fetchWithTimeout<NominatimSearchItem[]>(nomUrl.toString(), 5000, {
    'User-Agent': 'ClearAirWindow/1.0 (WinterHacks2026)',
  });

  return nomItems.map((item) => {
    const district = item.address?.state_district || item.address?.county;
    const state = item.address?.state || stateName;
    return {
      name:
        item.name ||
        item.address?.village ||
        item.address?.town ||
        item.address?.city ||
        item.display_name?.split(',')[0]?.trim() ||
        query,
      admin1: [district, state].filter(Boolean).join(', ') || state,
      country: item.address?.country || 'India',
      lat: Number(item.lat),
      lon: Number(item.lon),
    };
  });
}

function dedupeLocations(list: LocationPoint[]): LocationPoint[] {
  const seen = new Set<string>();
  const out: LocationPoint[] = [];
  for (const item of list) {
    const key = `${item.name.toLowerCase()}_${item.lat.toFixed(2)}_${item.lon.toFixed(2)}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

export async function reverseGeocode(lat: number, lon: number): Promise<LocationPoint> {
  const fallback: LocationPoint = {
    name: `Location (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
    country: 'India',
    lat,
    lon,
  };

  try {
    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.searchParams.set('lat', lat.toFixed(5));
    url.searchParams.set('lon', lon.toFixed(5));
    url.searchParams.set('format', 'jsonv2');

    const raw = await fetchWithTimeout<NominatimReverseRaw>(url.toString(), 5000, {
      'User-Agent': 'ClearAirWindow/1.0 (WinterHacks2026)',
    });

    const addr = raw.address;
    const locality =
      addr?.village ||
      addr?.town ||
      addr?.city ||
      addr?.suburb ||
      addr?.state_district ||
      addr?.state;
    if (!locality) return fallback;

    const district = addr?.state_district || addr?.county;
    return {
      name: locality,
      admin1: [district, addr?.state].filter(Boolean).join(', ') || addr?.state,
      country: addr?.country || 'India',
      lat,
      lon,
    };
  } catch {
    return fallback;
  }
}
