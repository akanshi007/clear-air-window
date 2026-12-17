import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLocationKey,
  parseCoordinates,
  parseDurationHours,
  parseForecastHours,
  ValidationError,
} from '../shared/utils/validation.js';
import { categorizeUsAqi } from '../shared/utils/aqi.js';

test('parseCoordinates validates bounds and missing values', () => {
  const valid = parseCoordinates('22.57', '88.36');
  assert.deepEqual(valid, { lat: 22.57, lon: 88.36 });

  assert.throws(() => parseCoordinates(undefined, '88.36'), ValidationError);
  assert.throws(() => parseCoordinates('91', '88.36'), ValidationError);
  assert.throws(() => parseCoordinates('22.57', '181'), ValidationError);
  assert.throws(() => parseCoordinates('abc', '88.36'), ValidationError);
});

test('parseDurationHours and parseForecastHours enforce constraints', () => {
  assert.equal(parseDurationHours(undefined), 2);
  assert.equal(parseDurationHours('3'), 3);
  assert.throws(() => parseDurationHours('4'), ValidationError);
  assert.equal(parseForecastHours('24'), 24);
  assert.throws(() => parseForecastHours('72'), ValidationError);
});

test('buildLocationKey rounds to 2 decimals', () => {
  assert.equal(buildLocationKey(22.5726, 88.3639), '22.57_88.36');
});

test('categorizeUsAqi returns expected US EPA labels', () => {
  assert.equal(categorizeUsAqi(35).label, 'Good');
  assert.equal(categorizeUsAqi(88).label, 'Moderate');
  assert.equal(categorizeUsAqi(130).label, 'Unhealthy for Sensitive Groups');
  assert.equal(categorizeUsAqi(null).label, 'Unavailable');
});
