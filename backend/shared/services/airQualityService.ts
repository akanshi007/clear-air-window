import { recordMetric } from '../aws/cloudwatchMetrics.js';
import { publishAlertToSns } from '../aws/snsAlerts.js';
import { getCacheStore } from '../cache/cacheStore.js';
import { fetchOpenMeteoBundle, fetchOpenMeteoHistory } from '../clients/openMeteo.js';
import type {
  AirQualityBundle,
  AlertEvaluationItem,
  AlertRule,
  ApiMeta,
  HistoricalDailyAverage,
  HistoricalTrendsResult,
  HourlyForecastPoint,
} from '../types/domain.js';
import { getCurrentLocalHourIso } from '../engine/recommendationEngine.js';
import { getAlertsStore } from '../store/alertsStore.js';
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
    await recordMetric('AirQualityCacheHit');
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

  await recordMetric('AirQualityCacheMiss');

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

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function averageFinite(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (valid.length === 0) return null;
  return round1(valid.reduce((s, n) => s + n, 0) / valid.length);
}

export async function getHistoricalTrends(
  lat: number,
  lon: number,
  locationName: string,
  days = 7
): Promise<HistoricalTrendsResult> {
  const raw = await fetchOpenMeteoHistory(lat, lon, days);
  const byDate = new Map<
    string,
    { pm25: Array<number | null>; pm10: Array<number | null>; aqi: Array<number | null> }
  >();

  for (const pt of raw.hourly) {
    const date = pt.time.slice(0, 10);
    const entry = byDate.get(date) ?? { pm25: [], pm10: [], aqi: [] };
    entry.pm25.push(pt.pm2_5);
    entry.pm10.push(pt.pm10);
    entry.aqi.push(pt.us_aqi);
    byDate.set(date, entry);
  }

  const dailyAverages: HistoricalDailyAverage[] = Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-days)
    .map(([date, bucket]) => {
      const validPm25 = bucket.pm25.filter(
        (v): v is number => typeof v === 'number' && Number.isFinite(v)
      );
      return {
        date,
        avg_pm25: averageFinite(bucket.pm25),
        avg_pm10: averageFinite(bucket.pm10),
        avg_us_aqi: averageFinite(bucket.aqi),
        max_pm25: validPm25.length > 0 ? round1(Math.max(...validPm25)) : null,
      };
    });

  const overallPm25 = averageFinite(dailyAverages.map((d) => d.avg_pm25));
  const overallPm10 = averageFinite(dailyAverages.map((d) => d.avg_pm10));

  let weeklyTrend: HistoricalTrendsResult['weekly_trend'] = 'Unknown';
  let comparisonNote = `Historical model averages across ${dailyAverages.length} day(s) for ${locationName}.`;

  const validDays = dailyAverages.filter((d) => d.avg_pm25 !== null);
  if (validDays.length >= 2) {
    const half = Math.floor(validDays.length / 2);
    const earlierAvg = averageFinite(validDays.slice(0, half).map((d) => d.avg_pm25));
    const recentAvg = averageFinite(validDays.slice(half).map((d) => d.avg_pm25));
    if (earlierAvg !== null && recentAvg !== null) {
      const delta = recentAvg - earlierAvg;
      if (delta > 3) weeklyTrend = 'Rising';
      else if (delta < -3) weeklyTrend = 'Falling';
      else weeklyTrend = 'Stable';

      const pct = earlierAvg > 0 ? Math.round(((recentAvg - earlierAvg) / earlierAvg) * 100) : 0;
      comparisonNote =
        pct > 0
          ? `Recent days averaged ${recentAvg} µg/m³ PM2.5 (~${pct}% higher than the earlier ${earlierAvg} µg/m³ baseline).`
          : pct < 0
            ? `Recent days averaged ${recentAvg} µg/m³ PM2.5 (~${Math.abs(pct)}% lower than the earlier ${earlierAvg} µg/m³ baseline).`
            : `Recent days averaged ${recentAvg} µg/m³ PM2.5, steady against the earlier period.`;
    }
  }

  return {
    location: {
      name: locationName,
      lat: raw.latitude,
      lon: raw.longitude,
      timezone: raw.timezone,
    },
    days,
    overall_avg_pm25: overallPm25,
    overall_avg_pm10: overallPm10,
    weekly_trend: weeklyTrend,
    comparison_note: comparisonNote,
    daily_averages: dailyAverages,
    hourly: raw.hourly.slice(-48),
  };
}

export async function evaluateAlertRules(rules: AlertRule[]): Promise<AlertEvaluationItem[]> {
  const store = getAlertsStore();
  const results: AlertEvaluationItem[] = [];

  for (const rule of rules) {
    if (!rule.enabled) continue;
    await recordMetric('AlertsEvaluated');

    const { bundle } = await getAirQualityBundle(rule.lat, rule.lon);
    const currentValue =
      rule.pollutant === 'pm2_5'
        ? bundle.current.pm2_5
        : rule.pollutant === 'pm10'
          ? bundle.current.pm10
          : bundle.current.us_aqi;

    const condition = rule.condition ?? 'above';
    const triggered =
      currentValue !== null &&
      Number.isFinite(currentValue) &&
      (condition === 'below' ? currentValue < rule.threshold : currentValue > rule.threshold);

    let emailPublished = false;
    let smsPublished = false;
    let previewText: string | undefined;

    if (triggered && currentValue !== null) {
      await recordMetric('AlertsTriggered');
      const outcome = await publishAlertToSns(rule, currentValue);
      emailPublished = outcome.emailPublished;
      smsPublished = outcome.smsPublished;
      previewText = outcome.previewText;
      await store.put({
        ...rule,
        last_triggered_at: new Date().toISOString(),
      });
    }

    const metricName =
      rule.pollutant === 'pm2_5' ? 'PM2.5' : rule.pollutant === 'pm10' ? 'PM10' : 'US AQI';
    const activity = rule.activity_name?.trim() || 'your activity';

    const message = triggered
      ? condition === 'below'
        ? `Right time for ${activity}! ${metricName} in ${rule.location_name} is ${currentValue?.toFixed(1)} (below your ${rule.threshold} goal).`
        : `Caution for ${activity}: ${metricName} in ${rule.location_name} is ${currentValue?.toFixed(1)} (above ${rule.threshold}).`
      : condition === 'below'
        ? `Waiting: ${metricName} in ${rule.location_name} is ${currentValue !== null ? currentValue.toFixed(1) : 'N/A'} (goal: below ${rule.threshold} for ${activity}).`
        : `${metricName} in ${rule.location_name} (${currentValue !== null ? currentValue.toFixed(1) : 'N/A'}) is safely within ${rule.threshold}.`;

    results.push({
      alert_id: rule.alert_id,
      location_name: rule.location_name,
      activity_name: rule.activity_name,
      pollutant: rule.pollutant,
      condition,
      threshold: rule.threshold,
      current_value: currentValue,
      triggered,
      sns_published: emailPublished || smsPublished,
      email_published: emailPublished,
      sms_published: smsPublished,
      message,
      preview_text: previewText,
    });
  }

  return results;
}
