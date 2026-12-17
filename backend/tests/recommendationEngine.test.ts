import test from 'node:test';
import assert from 'node:assert/strict';
import { generateRecommendations } from '../shared/engine/recommendationEngine.js';
import type { HourlyForecastPoint } from '../shared/types/domain.js';

function makeHourly(pm25Values: Array<number | null>, startHour = '2026-12-17T00:00'): HourlyForecastPoint[] {
  const [datePart, timePart] = startHour.split('T');
  const baseHour = Number(timePart.split(':')[0]);
  return pm25Values.map((pm25, idx) => {
    const h = baseHour + idx;
    const dayOffset = Math.floor(h / 24);
    const hourOfDay = h % 24;
    const day = Number(datePart.split('-')[2]) + dayOffset;
    const pad = (n: number) => String(n).padStart(2, '0');
    return {
      time: `2026-12-${pad(day)}T${pad(hourOfDay)}:00`,
      pm2_5: pm25,
      pm10: pm25 !== null ? pm25 + 15 : null,
      carbon_monoxide: 350,
      nitrogen_dioxide: 20,
      sulphur_dioxide: 8,
      ozone: 45,
      us_aqi: pm25 !== null ? Math.round(pm25 * 2) : null,
      european_aqi: 40,
      temperature_2m: 22,
      wind_speed_10m: 8,
      precipitation: 0,
    };
  });
}

test('ranks lowest PM2.5 windows and excludes past hours', () => {
  // Hours 00..05 are super clean (5), but anchor is 06:00 so they must be ignored
  const values = [
    5, 5, 5, 5, 5, 5, // 00..05 (past)
    20, 22, // 06..07 -> avg 21.0 (rank 1)
    55, 60, 58, 50, // 08..11
    26, 28, // 12..13 -> avg 27.0 (rank 2)
    48, 46, // 14..15
    30, 32, // 16..17 -> avg 31.0 (rank 3)
    45, 44, 42, 40, 38, 36,
  ];
  const hourly = makeHourly(values);

  const result = generateRecommendations({
    locationName: 'Kolkata',
    durationHours: 2,
    hourly,
    currentLocalHour: '2026-12-17T06:00',
  });

  assert.equal(result.recommendations.length, 3);
  assert.equal(result.recommendations[0].start, '2026-12-17T06:00');
  assert.equal(result.recommendations[0].end, '2026-12-17T08:00');
  assert.equal(result.recommendations[0].average_pm25, 21);
  assert.equal(result.recommendations[1].start, '2026-12-17T12:00');
  assert.equal(result.recommendations[2].start, '2026-12-17T16:00');
  assert.match(result.disclaimer, /not a guarantee/i);
});

test('excludes windows with null PM2.5 values', () => {
  const hourly = makeHourly([10, null, 30, 32, 40, 42, 50, 52], '2026-12-17T10:00');
  const result = generateRecommendations({
    locationName: 'Delhi',
    durationHours: 2,
    hourly,
    currentLocalHour: '2026-12-17T10:00',
  });

  // Windows touching index 1 (null) must be skipped; best valid is 12:00-14:00 (avg 31)
  assert.equal(result.recommendations[0].start, '2026-12-17T12:00');
  assert.equal(result.recommendations[0].average_pm25, 31);
});

test('applies diversity pass to avoid returning only shifted overlapping slots', () => {
  // 06..09 all low (12, 12, 13, 14), 14..15 medium (20, 20), 20..21 medium (22, 22)
  const hourly = makeHourly(
    [12, 12, 13, 14, 50, 50, 50, 50, 20, 20, 50, 50, 50, 50, 22, 22],
    '2026-12-17T06:00'
  );
  const result = generateRecommendations({
    locationName: 'Mumbai',
    durationHours: 2,
    hourly,
    currentLocalHour: '2026-12-17T06:00',
  });

  assert.equal(result.recommendations[0].start, '2026-12-17T06:00');
  // 07:00-09:00 overlaps with 06:00-08:00, so diversity pass skips it and picks 08:00-10:00
  assert.equal(result.recommendations[1].start, '2026-12-17T08:00');
  assert.equal(result.recommendations[2].start, '2026-12-17T14:00');
});
