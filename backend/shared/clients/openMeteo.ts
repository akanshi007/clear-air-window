import dns from 'node:dns';
import type {
  AirQualityBundle,
  CurrentAirQuality,
  HourlyForecastPoint,
  WeatherSnapshot,
} from '../types/domain.js';
import { categorizeUsAqi } from '../utils/aqi.js';
import { buildLocationKey } from '../utils/validation.js';

// Prefer IPv4 DNS results first to avoid cold IPv6 connect stalls on Windows/Node fetch
dns.setDefaultResultOrder('ipv4first');

interface OpenMeteoAirQualityRaw {
  latitude: number;
  longitude: number;
  timezone: string;
  utc_offset_seconds: number;
  current?: {
    time: string;
    pm2_5?: number | null;
    pm10?: number | null;
    carbon_monoxide?: number | null;
    nitrogen_dioxide?: number | null;
    sulphur_dioxide?: number | null;
    ozone?: number | null;
    us_aqi?: number | null;
    european_aqi?: number | null;
  };
  hourly?: {
    time: string[];
    pm2_5?: Array<number | null>;
    pm10?: Array<number | null>;
    carbon_monoxide?: Array<number | null>;
    nitrogen_dioxide?: Array<number | null>;
    sulphur_dioxide?: Array<number | null>;
    ozone?: Array<number | null>;
    us_aqi?: Array<number | null>;
    european_aqi?: Array<number | null>;
  };
}

interface OpenMeteoWeatherRaw {
  current?: {
    time: string;
    temperature_2m?: number | null;
    relative_humidity_2m?: number | null;
    precipitation?: number | null;
    wind_speed_10m?: number | null;
    wind_direction_10m?: number | null;
  };
  hourly?: {
    time: string[];
    temperature_2m?: Array<number | null>;
    wind_speed_10m?: Array<number | null>;
    precipitation?: Array<number | null>;
    uv_index?: Array<number | null>;
  };
}

export async function fetchWithTimeout<T>(url: string, timeoutMs = 8000, headers?: Record<string, string>): Promise<T> {
  const attempt = async (): Promise<T> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          ...headers,
        },
      });
      if (!res.ok) {
        throw new Error(`Upstream API returned HTTP ${res.status} for ${new URL(url).hostname}`);
      }
      return (await res.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    return await attempt();
  } catch (err) {
    // One fast retry on transient timeout/network blip
    const isTransient =
      err instanceof Error &&
      (err.name === 'AbortError' || /fetch failed|ECONNRESET|ETIMEDOUT/i.test(err.message));
    if (!isTransient) throw err;
    return await attempt();
  }
}

function toNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export async function fetchOpenMeteoBundle(
  lat: number,
  lon: number,
  ttlSeconds = Number(process.env.CACHE_TTL_SECONDS || 1800)
): Promise<AirQualityBundle> {
  const timeoutMs = Number(process.env.UPSTREAM_TIMEOUT_MS || 5000);

  const aqUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  aqUrl.searchParams.set('latitude', lat.toFixed(4));
  aqUrl.searchParams.set('longitude', lon.toFixed(4));
  aqUrl.searchParams.set(
    'current',
    'pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi,european_aqi'
  );
  aqUrl.searchParams.set(
    'hourly',
    'pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi,european_aqi'
  );
  aqUrl.searchParams.set('timezone', 'auto');
  aqUrl.searchParams.set('forecast_days', '3');

  const weatherUrl = new URL('https://api.open-meteo.com/v1/forecast');
  weatherUrl.searchParams.set('latitude', lat.toFixed(4));
  weatherUrl.searchParams.set('longitude', lon.toFixed(4));
  weatherUrl.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_direction_10m'
  );
  weatherUrl.searchParams.set('hourly', 'temperature_2m,wind_speed_10m,precipitation,uv_index');
  weatherUrl.searchParams.set('timezone', 'auto');
  weatherUrl.searchParams.set('forecast_days', '3');

  const [aqRaw, weatherRaw] = await Promise.all([
    fetchWithTimeout<OpenMeteoAirQualityRaw>(aqUrl.toString(), timeoutMs),
    fetchWithTimeout<OpenMeteoWeatherRaw>(weatherUrl.toString(), timeoutMs).catch(() => null),
  ]);

  const weatherHourlyMap = new Map<
    string,
    {
      temperature_2m: number | null;
      wind_speed_10m: number | null;
      precipitation: number | null;
      uv_index: number | null;
    }
  >();

  if (weatherRaw?.hourly?.time) {
    const times = weatherRaw.hourly.time;
    for (let i = 0; i < times.length; i++) {
      weatherHourlyMap.set(times[i], {
        temperature_2m: toNullableNumber(weatherRaw.hourly.temperature_2m?.[i]),
        wind_speed_10m: toNullableNumber(weatherRaw.hourly.wind_speed_10m?.[i]),
        precipitation: toNullableNumber(weatherRaw.hourly.precipitation?.[i]),
        uv_index: toNullableNumber(weatherRaw.hourly.uv_index?.[i]),
      });
    }
  }

  const usAqi = toNullableNumber(aqRaw.current?.us_aqi);
  const current: CurrentAirQuality = {
    pm2_5: toNullableNumber(aqRaw.current?.pm2_5),
    pm10: toNullableNumber(aqRaw.current?.pm10),
    carbon_monoxide: toNullableNumber(aqRaw.current?.carbon_monoxide),
    nitrogen_dioxide: toNullableNumber(aqRaw.current?.nitrogen_dioxide),
    sulphur_dioxide: toNullableNumber(aqRaw.current?.sulphur_dioxide),
    ozone: toNullableNumber(aqRaw.current?.ozone),
    us_aqi: usAqi,
    european_aqi: toNullableNumber(aqRaw.current?.european_aqi),
    us_aqi_category: categorizeUsAqi(usAqi),
    measured_at: aqRaw.current?.time || new Date().toISOString(),
  };

  const currentHourKey = (weatherRaw?.current?.time || current.measured_at).slice(0, 13) + ':00';
  const currentUv = weatherHourlyMap.get(currentHourKey)?.uv_index ?? null;

  const weather: WeatherSnapshot = {
    temperature_2m: toNullableNumber(weatherRaw?.current?.temperature_2m),
    relative_humidity_2m: toNullableNumber(weatherRaw?.current?.relative_humidity_2m),
    precipitation: toNullableNumber(weatherRaw?.current?.precipitation),
    wind_speed_10m: toNullableNumber(weatherRaw?.current?.wind_speed_10m),
    wind_direction_10m: toNullableNumber(weatherRaw?.current?.wind_direction_10m),
    uv_index: currentUv,
    time: weatherRaw?.current?.time || current.measured_at,
  };

  const aqTimes = aqRaw.hourly?.time || [];
  const hourly: HourlyForecastPoint[] = aqTimes.map((time, idx) => {
    const w = weatherHourlyMap.get(time);
    return {
      time,
      pm2_5: toNullableNumber(aqRaw.hourly?.pm2_5?.[idx]),
      pm10: toNullableNumber(aqRaw.hourly?.pm10?.[idx]),
      carbon_monoxide: toNullableNumber(aqRaw.hourly?.carbon_monoxide?.[idx]),
      nitrogen_dioxide: toNullableNumber(aqRaw.hourly?.nitrogen_dioxide?.[idx]),
      sulphur_dioxide: toNullableNumber(aqRaw.hourly?.sulphur_dioxide?.[idx]),
      ozone: toNullableNumber(aqRaw.hourly?.ozone?.[idx]),
      us_aqi: toNullableNumber(aqRaw.hourly?.us_aqi?.[idx]),
      european_aqi: toNullableNumber(aqRaw.hourly?.european_aqi?.[idx]),
      temperature_2m: w?.temperature_2m ?? null,
      wind_speed_10m: w?.wind_speed_10m ?? null,
      precipitation: w?.precipitation ?? null,
    };
  });

  const fetchedAt = new Date().toISOString();
  const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;

  return {
    location_key: buildLocationKey(lat, lon),
    latitude: aqRaw.latitude ?? lat,
    longitude: aqRaw.longitude ?? lon,
    timezone: aqRaw.timezone || 'UTC',
    utc_offset_seconds: aqRaw.utc_offset_seconds ?? 0,
    current,
    weather,
    hourly,
    source: 'Open-Meteo Air Quality & Weather APIs',
    data_type: 'model_forecast',
    fetched_at: fetchedAt,
    expires_at: expiresAt,
  };
}

export interface OpenMeteoHistoryBundle {
  latitude: number;
  longitude: number;
  timezone: string;
  hourly: Array<{
    time: string;
    pm2_5: number | null;
    pm10: number | null;
    us_aqi: number | null;
  }>;
}

export async function fetchOpenMeteoHistory(
  lat: number,
  lon: number,
  pastDays = 7
): Promise<OpenMeteoHistoryBundle> {
  const timeoutMs = Number(process.env.UPSTREAM_TIMEOUT_MS || 5000);
  const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  url.searchParams.set('latitude', lat.toFixed(4));
  url.searchParams.set('longitude', lon.toFixed(4));
  url.searchParams.set('hourly', 'pm2_5,pm10,us_aqi');
  url.searchParams.set('past_days', String(pastDays));
  url.searchParams.set('forecast_days', '1');
  url.searchParams.set('timezone', 'auto');

  const raw = await fetchWithTimeout<OpenMeteoAirQualityRaw>(url.toString(), timeoutMs);
  const times = raw.hourly?.time || [];
  const hourly = times.map((time, idx) => ({
    time,
    pm2_5: toNullableNumber(raw.hourly?.pm2_5?.[idx]),
    pm10: toNullableNumber(raw.hourly?.pm10?.[idx]),
    us_aqi: toNullableNumber(raw.hourly?.us_aqi?.[idx]),
  }));

  return {
    latitude: raw.latitude ?? lat,
    longitude: raw.longitude ?? lon,
    timezone: raw.timezone || 'UTC',
    hourly,
  };
}
