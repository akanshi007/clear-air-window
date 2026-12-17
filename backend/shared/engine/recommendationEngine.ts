import type {
  HourlyForecastPoint,
  RecommendationResult,
  TimeWindowRecommendation,
} from '../types/domain.js';

export interface RecommendationOptions {
  locationName: string;
  durationHours: 1 | 2 | 3;
  hourly: HourlyForecastPoint[];
  /** Local ISO prefix at target location, e.g. "2026-12-17T12:00". Derived from utcOffsetSeconds if omitted. */
  currentLocalHour?: string;
  utcOffsetSeconds?: number;
  maxUpcomingHours?: number;
}

interface CandidateWindow {
  startIndex: number;
  endIndex: number;
  start: string;
  end: string;
  average_pm25: number;
  average_pm10: number | null;
  average_us_aqi: number | null;
  wind_speed_avg: number | null;
  precipitation_max: number | null;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function averageFinite(values: Array<number | null | undefined>): number | null {
  const valid = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (valid.length === 0) return null;
  return round1(valid.reduce((acc, n) => acc + n, 0) / valid.length);
}

/**
 * Adds `hours` to an Open-Meteo local ISO timestamp like "2026-12-17T23:00" without timezone drift.
 */
export function addHoursToLocalIso(isoLocal: string, hours: number): string {
  const [datePart, timePart = '00:00'] = isoLocal.split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);
  const utcMs = Date.UTC(year, (month || 1) - 1, day || 1, (hour || 0) + hours, minute || 0);
  const d = new Date(utcMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export function getCurrentLocalHourIso(utcOffsetSeconds = 0, nowMs = Date.now()): string {
  const localMs = nowMs + utcOffsetSeconds * 1000;
  const d = new Date(localMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:00`;
}

function windowsOverlap(a: CandidateWindow, b: CandidateWindow): boolean {
  return a.startIndex <= b.endIndex && b.startIndex <= a.endIndex;
}

export function generateRecommendations(options: RecommendationOptions): RecommendationResult {
  const {
    locationName,
    durationHours,
    hourly,
    utcOffsetSeconds = 0,
    maxUpcomingHours = 24,
  } = options;

  const anchorHour = options.currentLocalHour || getCurrentLocalHourIso(utcOffsetSeconds);

  // Evaluate only upcoming hours (at or after current local hour), capped to next 24h
  const upcoming = hourly
    .filter((pt) => pt.time >= anchorHour)
    .slice(0, maxUpcomingHours);

  const validUpcomingPm25 = upcoming
    .map((pt) => pt.pm2_5)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

  const baselineAvg =
    validUpcomingPm25.length > 0
      ? round1(validUpcomingPm25.reduce((sum, v) => sum + v, 0) / validUpcomingPm25.length)
      : null;

  const candidates: CandidateWindow[] = [];

  for (let i = 0; i <= upcoming.length - durationHours; i++) {
    const slice = upcoming.slice(i, i + durationHours);
    // Strict completeness: exclude any window that has null/non-finite PM2.5
    const allPm25Valid = slice.every((pt) => typeof pt.pm2_5 === 'number' && Number.isFinite(pt.pm2_5));
    if (!allPm25Valid) continue;

    const avgPm25 = round1(
      slice.reduce((sum, pt) => sum + (pt.pm2_5 as number), 0) / durationHours
    );
    const avgPm10 = averageFinite(slice.map((pt) => pt.pm10));
    const avgAqi = averageFinite(slice.map((pt) => pt.us_aqi));
    const windAvg = averageFinite(slice.map((pt) => pt.wind_speed_10m));

    const precipVals = slice
      .map((pt) => pt.precipitation)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const precipMax = precipVals.length > 0 ? round1(Math.max(...precipVals)) : null;

    const start = slice[0].time;
    const end = addHoursToLocalIso(slice[slice.length - 1].time, 1);

    candidates.push({
      startIndex: i,
      endIndex: i + durationHours - 1,
      start,
      end,
      average_pm25: avgPm25,
      average_pm10: avgPm10,
      average_us_aqi: avgAqi !== null ? Math.round(avgAqi) : null,
      wind_speed_avg: windAvg,
      precipitation_max: precipMax,
    });
  }

  candidates.sort((a, b) => {
    if (a.average_pm25 !== b.average_pm25) return a.average_pm25 - b.average_pm25;
    const aPm10 = a.average_pm10 ?? Number.POSITIVE_INFINITY;
    const bPm10 = b.average_pm10 ?? Number.POSITIVE_INFINITY;
    if (aPm10 !== bPm10) return aPm10 - bPm10;
    return a.start.localeCompare(b.start);
  });

  // Diversity pass: pick #1, then prefer non-overlapping windows for #2 and #3
  const chosen: CandidateWindow[] = [];
  for (const cand of candidates) {
    if (chosen.length >= 3) break;
    if (chosen.every((picked) => !windowsOverlap(picked, cand))) {
      chosen.push(cand);
    }
  }

  // Fallback: if fewer than 3 non-overlapping windows exist, fill with best remaining windows
  if (chosen.length < 3) {
    for (const cand of candidates) {
      if (chosen.length >= 3) break;
      if (!chosen.includes(cand)) {
        chosen.push(cand);
      }
    }
  }

  const recommendations: TimeWindowRecommendation[] = chosen.map((win, idx) => {
    const pctBetter =
      baselineAvg && baselineAvg > 0
        ? Math.round(((baselineAvg - win.average_pm25) / baselineAvg) * 100)
        : 0;

    let comparisonText: string;
    if (pctBetter > 0) {
      comparisonText = `${pctBetter}% lower than the upcoming 24h average (${baselineAvg} µg/m³)`;
    } else if (pctBetter === 0 && baselineAvg !== null) {
      comparisonText = `matches the upcoming 24h average (${baselineAvg} µg/m³)`;
    } else if (baselineAvg !== null) {
      comparisonText = `close to the upcoming 24h average (${baselineAvg} µg/m³)`;
    } else {
      comparisonText = 'lowest available forecast slot';
    }

    const prefix =
      idx === 0
        ? 'Lowest predicted average PM2.5'
        : `Rank #${idx + 1} comparatively lower PM2.5 window`;

    const weatherSuffix =
      win.precipitation_max !== null && win.precipitation_max > 0.2
        ? ` Note: up to ${win.precipitation_max} mm/h rain forecast.`
        : win.wind_speed_avg !== null && win.wind_speed_avg >= 12
          ? ` Moderate wind (${win.wind_speed_avg} km/h) may aid dispersion.`
          : '';

    return {
      rank: idx + 1,
      start: win.start,
      end: win.end,
      duration_hours: durationHours,
      average_pm25: win.average_pm25,
      average_pm10: win.average_pm10,
      average_us_aqi: win.average_us_aqi,
      percent_better_than_avg: pctBetter,
      wind_speed_avg: win.wind_speed_avg,
      precipitation_max: win.precipitation_max,
      reason: `${prefix} (${win.average_pm25} µg/m³) — ${comparisonText}.${weatherSuffix}`,
      confidence: win.average_pm10 !== null ? 'High' : 'Medium',
    };
  });

  return {
    location: locationName,
    duration_hours: durationHours,
    evaluated_hours: upcoming.length,
    baseline_24h_avg_pm25: baselineAvg,
    recommendations,
    disclaimer:
      'Comparatively better forecast window based on Open-Meteo model data — not a guarantee that outdoor air is medically safe.',
    limitations: [
      'Hourly forecasts are model estimates and may differ from hyper-local street conditions.',
      'Lower PM2.5 does not guarantee all other pollutants (such as ozone or NO2) are low.',
      'Relative ranking identifies cleaner hours compared to the rest of the day, not medical safety.',
    ],
  };
}
