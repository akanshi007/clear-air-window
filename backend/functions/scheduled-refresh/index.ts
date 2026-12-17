import { evaluateAlertRules, getAirQualityBundle } from '../../shared/services/airQualityService.js';
import { getAlertsStore } from '../../shared/store/alertsStore.js';

const PRIORITY_INDIAN_CITIES = [
  { name: 'Kolkata', lat: 22.57, lon: 88.36 },
  { name: 'Delhi', lat: 28.61, lon: 77.21 },
  { name: 'Mumbai', lat: 19.08, lon: 72.88 },
  { name: 'Bengaluru', lat: 12.97, lon: 77.59 },
  { name: 'Chennai', lat: 13.08, lon: 80.27 },
  { name: 'Hyderabad', lat: 17.38, lon: 78.49 },
];

/**
 * Triggered on a schedule by Amazon EventBridge to warm AirQualityCache
 * and evaluate enabled DynamoDB Alerts for Amazon SNS notifications.
 */
export async function handler(): Promise<{
  refreshed_cities: number;
  alerts_evaluated: number;
  alerts_triggered: number;
}> {
  await Promise.allSettled(
    PRIORITY_INDIAN_CITIES.map((city) => getAirQualityBundle(city.lat, city.lon))
  );

  const alertsStore = getAlertsStore();
  const enabledRules = await alertsStore.listAllEnabled();
  const evaluations = await evaluateAlertRules(enabledRules);
  const triggeredCount = evaluations.filter((e) => e.triggered).length;

  console.info(
    JSON.stringify({
      level: 'info',
      event: 'EventBridgeScheduledRefreshComplete',
      refreshed_cities: PRIORITY_INDIAN_CITIES.length,
      alerts_evaluated: evaluations.length,
      alerts_triggered: triggeredCount,
    })
  );

  return {
    refreshed_cities: PRIORITY_INDIAN_CITIES.length,
    alerts_evaluated: evaluations.length,
    alerts_triggered: triggeredCount,
  };
}
