import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeHourlyTrends } from '../shared/engine/trendAnalysis.js';
import type { HourlyForecastPoint } from '../shared/types/domain.js';

function pts(values: number[]): HourlyForecastPoint[] {
  return values.map((pm2_5, i) => ({
    time: `2026-12-17T${String(i).padStart(2, '0')}:00`,
    pm2_5,
    pm10: pm2_5 + 10,
    carbon_monoxide: 300,
    nitrogen_dioxide: 15,
    sulphur_dioxide: 6,
    ozone: 40,
    us_aqi: pm2_5 * 2,
    european_aqi: 30,
    temperature_2m: 22,
    wind_speed_10m: 8,
    precipitation: 0,
  }));
}

test('analyzeHourlyTrends detects rising trend and sudden spikes', () => {
  const insight = analyzeHourlyTrends(pts([20, 22, 21, 24, 48, 52, 55, 58]));
  assert.equal(insight.direction, 'Rising');
  assert.equal(insight.peak_pm25, 58);
  assert.equal(insight.lowest_pm25, 20);
  assert.deepEqual(insight.spike_hours, ['2026-12-17T04:00']);
});

test('analyzeHourlyTrends detects falling trend without spikes', () => {
  const insight = analyzeHourlyTrends(pts([80, 75, 70, 65, 50, 45, 40, 35]));
  assert.equal(insight.direction, 'Falling');
  assert.equal(insight.spike_hours.length, 0);
  assert.ok((insight.change_percent ?? 0) < 0);
});
