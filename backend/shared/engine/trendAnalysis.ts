import type { HourlyForecastPoint } from '../types/domain.js';

export interface StatisticalTrendInsight {
  direction: 'Rising' | 'Falling' | 'Stable' | 'Unknown';
  change_percent: number | null;
  peak_hour: string | null;
  peak_pm25: number | null;
  lowest_hour: string | null;
  lowest_pm25: number | null;
  spike_hours: string[];
  summary: string;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Performs statistical analysis on upcoming hourly PM2.5 forecasts (Feature 13)
 * without training an external ML model: detects trend direction, percentage shift,
 * peak/lowest hours, and sudden hourly spikes (>20% and >12 ug/m3 jump).
 */
export function analyzeHourlyTrends(points: HourlyForecastPoint[]): StatisticalTrendInsight {
  const valid = points.filter(
    (p): p is HourlyForecastPoint & { pm2_5: number } =>
      typeof p.pm2_5 === 'number' && Number.isFinite(p.pm2_5)
  );

  if (valid.length < 4) {
    return {
      direction: 'Unknown',
      change_percent: null,
      peak_hour: null,
      peak_pm25: null,
      lowest_hour: null,
      lowest_pm25: null,
      spike_hours: [],
      summary: 'Not enough valid forecast hours to compute a statistical trend.',
    };
  }

  const half = Math.floor(valid.length / 2);
  const firstHalfAvg = valid.slice(0, half).reduce((s, p) => s + p.pm2_5, 0) / half;
  const secondHalfAvg =
    valid.slice(half).reduce((s, p) => s + p.pm2_5, 0) / (valid.length - half);

  const delta = secondHalfAvg - firstHalfAvg;
  const changePercent =
    firstHalfAvg > 0 ? Math.round(((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100) : 0;

  let direction: StatisticalTrendInsight['direction'] = 'Stable';
  if (delta > 3) direction = 'Rising';
  else if (delta < -3) direction = 'Falling';

  let peak = valid[0];
  let lowest = valid[0];
  const spikeHours: string[] = [];

  for (let i = 0; i < valid.length; i++) {
    const cur = valid[i];
    if (cur.pm2_5 > peak.pm2_5) peak = cur;
    if (cur.pm2_5 < lowest.pm2_5) lowest = cur;

    if (i > 0) {
      const prev = valid[i - 1];
      const jump = cur.pm2_5 - prev.pm2_5;
      if (jump >= 12 && prev.pm2_5 > 0 && jump / prev.pm2_5 >= 0.2) {
        spikeHours.push(cur.time);
      }
    }
  }

  const trendPhrase =
    direction === 'Rising'
      ? `PM2.5 is projected to rise (~${Math.abs(changePercent)}% higher in the second half of the 24h window)`
      : direction === 'Falling'
        ? `PM2.5 is projected to ease (~${Math.abs(changePercent)}% lower in the second half of the 24h window)`
        : 'PM2.5 levels remain relatively steady across the next 24 hours';

  const spikePhrase =
    spikeHours.length > 0
      ? ` Sharp upward jump detected at ${spikeHours.length} hour${spikeHours.length > 1 ? 's' : ''}.`
      : '';

  return {
    direction,
    change_percent: changePercent,
    peak_hour: peak.time,
    peak_pm25: round1(peak.pm2_5),
    lowest_hour: lowest.time,
    lowest_pm25: round1(lowest.pm2_5),
    spike_hours: spikeHours,
    summary: `${trendPhrase}.${spikePhrase}`,
  };
}
