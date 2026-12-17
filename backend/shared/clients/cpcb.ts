import type { CpcbStationReading } from '../types/domain.js';
import { fetchWithTimeout } from './openMeteo.js';

interface DataGovResponse {
  records?: Array<{
    station?: string;
    city?: string;
    state?: string;
    latitude?: string | number;
    longitude?: string | number;
    pollutant_id?: string;
    pollutant_avg?: string | number;
    last_update?: string;
  }>;
}

const CPCB_RESOURCE_ID = '3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69';

/**
 * Optional CPCB enrichment from data.gov.in when DATA_GOV_API_KEY is configured.
 * Returns [] cleanly when unconfigured or unavailable so core Open-Meteo flow never breaks.
 */
export async function fetchOptionalCpcbStations(cityFilter?: string): Promise<CpcbStationReading[]> {
  const apiKey = process.env.DATA_GOV_API_KEY?.trim();
  if (!apiKey) return [];

  try {
    const url = new URL(`https://api.data.gov.in/resource/${CPCB_RESOURCE_ID}`);
    url.searchParams.set('api-key', apiKey);
    url.searchParams.set('format', 'json');
    url.searchParams.set('limit', '50');
    url.searchParams.set('filters[pollutant_id]', 'PM2.5');
    if (cityFilter) {
      url.searchParams.set('filters[city]', cityFilter);
    }

    const raw = await fetchWithTimeout<DataGovResponse>(url.toString(), 4000);
    const records = raw.records || [];

    return records
      .map((rec, index): CpcbStationReading | null => {
        const lat = Number(rec.latitude);
        const lon = Number(rec.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || !rec.station) return null;

        const avgNum = Number(rec.pollutant_avg);
        return {
          id: `${rec.station}-${index}`,
          station_name: rec.station,
          city: rec.city || 'Unknown',
          state: rec.state || 'India',
          latitude: lat,
          longitude: lon,
          pollutant_id: rec.pollutant_id || 'PM2.5',
          pollutant_avg: Number.isFinite(avgNum) ? avgNum : null,
          last_update: rec.last_update || '',
          source: 'CPCB / data.gov.in',
          data_type: 'station_observation',
        };
      })
      .filter((item): item is CpcbStationReading => item !== null);
  } catch {
    return [];
  }
}
