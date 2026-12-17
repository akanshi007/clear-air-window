import test from 'node:test';
import assert from 'node:assert/strict';
import type { APIGatewayProxyEvent } from 'aws-lambda';
import { handler as healthHandler } from '../functions/get-health/index.js';
import { handler as preferencesHandler } from '../functions/preferences/index.js';
import { handler as alertsHandler } from '../functions/alerts/index.js';
import { askPollutionAssistant } from '../shared/aws/bedrockAssistant.js';
import { parseHistoryDays, parseUserId, ValidationError } from '../shared/utils/validation.js';
import type { AirQualityBundle, RecommendationResult } from '../shared/types/domain.js';

function makeEvent(
  method: string,
  path: string,
  query: Record<string, string> = {},
  body?: unknown
): APIGatewayProxyEvent {
  return {
    httpMethod: method,
    path,
    queryStringParameters: query,
    body: body ? JSON.stringify(body) : null,
  } as unknown as APIGatewayProxyEvent;
}

test('parseHistoryDays and parseUserId enforce input bounds', () => {
  assert.equal(parseHistoryDays(undefined), 7);
  assert.equal(parseHistoryDays('30'), 30);
  assert.throws(() => parseHistoryDays('0'), ValidationError);
  assert.throws(() => parseHistoryDays('99'), ValidationError);

  assert.equal(parseUserId(undefined), 'default-user');
  assert.equal(parseUserId('student_01'), 'student_01');
  assert.throws(() => parseUserId('bad user!'), ValidationError);
});

test('health handler reports AWS integration readiness', async () => {
  const res = await healthHandler(makeEvent('GET', '/api/health'));
  assert.equal(res.statusCode, 200);
  const json = JSON.parse(res.body) as {
    success: boolean;
    data: { aws_integrations: Record<string, string> };
  };
  assert.equal(json.success, true);
  assert.equal(json.data.aws_integrations.dynamodb_cache, 'memory');
  assert.equal(json.data.aws_integrations.sns_alerts, 'local-fallback');
  assert.equal(json.data.aws_integrations.bedrock_assistant, 'local-fallback');
});

test('preferences handler saves and retrieves user preferences and profile cleanly', async () => {
  const saveRes = await preferencesHandler(
    makeEvent(
      'POST',
      '/api/preferences',
      {},
      {
        user_id: 'tester-1',
        profile: {
          first_name: 'Hitesh',
          last_name: 'Kumar',
          email: 'hitesh@example.com',
          mobile: '9876543210',
          auth_provider: 'form',
        },
        activity_type: 'Run',
        activity_duration: 1,
        pm25_threshold: 45,
        saved_locations: [
          { name: 'Kolkata', lat: 22.57, lon: 88.36, tag: 'Home', country: 'India' },
        ],
      }
    )
  );
  assert.equal(saveRes.statusCode, 200);

  const getRes = await preferencesHandler(
    makeEvent('GET', '/api/preferences', { user_id: 'tester-1' })
  );
  assert.equal(getRes.statusCode, 200);
  const parsed = JSON.parse(getRes.body) as {
    data: {
      preferences: {
        profile: { first_name: string; mobile: string };
        activity_type: string;
        activity_duration: number;
        pm25_threshold: number;
      };
    };
  };
  assert.equal(parsed.data.preferences.profile.first_name, 'Hitesh');
  assert.equal(parsed.data.preferences.profile.mobile, '9876543210');
  assert.equal(parsed.data.preferences.activity_type, 'Run');
  assert.equal(parsed.data.preferences.activity_duration, 1);
  assert.equal(parsed.data.preferences.pm25_threshold, 45);
});

test('alerts handler validates deletions and rejects invalid threshold', async () => {
  const badRes = await alertsHandler(
    makeEvent('POST', '/api/alerts', {}, { lat: 22.57, lon: 88.36, threshold: 2 })
  );
  assert.equal(badRes.statusCode, 400);

  const delMissing = await alertsHandler(makeEvent('DELETE', '/api/alerts', { user_id: 'tester-1' }));
  assert.equal(delMissing.statusCode, 400);
});

test('grounded pollution assistant answers strictly from live context', async () => {
  const bundle: AirQualityBundle = {
    location_key: '22.57_88.36',
    latitude: 22.57,
    longitude: 88.36,
    timezone: 'Asia/Kolkata',
    utc_offset_seconds: 19800,
    current: {
      pm2_5: 42.5,
      pm10: 78.0,
      carbon_monoxide: 410,
      nitrogen_dioxide: 24,
      sulphur_dioxide: 10,
      ozone: 48,
      us_aqi: 118,
      european_aqi: 62,
      us_aqi_category: {
        label: 'Unhealthy for Sensitive Groups',
        range: '101–150',
        level: 'sensitive',
        guidance: 'Sensitive groups should prefer lower-pollution time windows.',
      },
      measured_at: '2026-12-17T10:00',
    },
    weather: {
      temperature_2m: 24.5,
      relative_humidity_2m: 58,
      precipitation: 0,
      wind_speed_10m: 5.4,
      wind_direction_10m: 310,
      time: '2026-12-17T10:00',
    },
    hourly: [],
    source: 'Open-Meteo Air Quality & Weather APIs',
    data_type: 'model_forecast',
    fetched_at: '2026-12-17T10:00:00Z',
    expires_at: 9999999999,
  };

  const recommendations: RecommendationResult = {
    location: 'Kolkata',
    duration_hours: 2,
    evaluated_hours: 24,
    baseline_24h_avg_pm25: 50,
    recommendations: [
      {
        rank: 1,
        start: '2026-12-17T14:00',
        end: '2026-12-17T16:00',
        duration_hours: 2,
        average_pm25: 28.0,
        average_pm10: 48.0,
        average_us_aqi: 84,
        percent_better_than_avg: 44,
        wind_speed_avg: 11.2,
        precipitation_max: 0,
        reason: 'Lowest predicted average PM2.5',
        confidence: 'High',
      },
    ],
    disclaimer: 'Relative forecast comparison only.',
    limitations: [],
  };

  const response = await askPollutionAssistant({
    question: 'When is the best window to go cycling?',
    locationName: 'Kolkata',
    bundle,
    recommendations,
    trendInsight: {
      direction: 'Falling',
      change_percent: -18,
      peak_hour: '2026-12-17T08:00',
      peak_pm25: 62,
      lowest_hour: '2026-12-17T15:00',
      lowest_pm25: 26,
      spike_hours: [],
      summary: 'PM2.5 is projected to ease across the day.',
    },
  });

  assert.equal(response.provider, 'grounded-local-engine');
  assert.equal(response.language, 'en');
  assert.match(response.answer, /2:00 PM to 4:00 PM/);
  assert.match(response.answer, /28\.0/);
  assert.match(response.disclaimer, /not medical advice/i);

  const hindiResponse = await askPollutionAssistant({
    question: 'आज बाहर टहलने के लिए सबसे साफ समय कब है?',
    locationName: 'Kolkata',
    bundle,
    recommendations,
    trendInsight: {
      direction: 'Falling',
      change_percent: -18,
      peak_hour: '2026-12-17T08:00',
      peak_pm25: 62,
      lowest_hour: '2026-12-17T15:00',
      lowest_pm25: 26,
      spike_hours: [],
      summary: 'PM2.5 is projected to ease across the day.',
    },
  });

  assert.equal(hindiResponse.language, 'hi');
  assert.match(hindiResponse.answer, /[\u0900-\u097F]/);
  assert.match(hindiResponse.answer, /2:00 PM से 4:00 PM/);

  const partyResponse = await askPollutionAssistant({
    question: 'Is it good for an outdoor rooftop party tonight?',
    locationName: 'Kolkata',
    bundle,
    recommendations,
    trendInsight: {
      direction: 'Falling',
      change_percent: -18,
      peak_hour: '2026-12-17T08:00',
      peak_pm25: 62,
      lowest_hour: '2026-12-17T15:00',
      lowest_pm25: 26,
      spike_hours: [],
      summary: 'PM2.5 is projected to ease across the day.',
    },
  });
  assert.match(partyResponse.answer, /party|gathering/i);

  const elderHindiResponse = await askPollutionAssistant({
    question: 'क्या बुजुर्ग लोग आज टहलने जा सकते हैं?',
    locationName: 'Kolkata',
    bundle,
    recommendations,
    trendInsight: {
      direction: 'Falling',
      change_percent: -18,
      peak_hour: '2026-12-17T08:00',
      peak_pm25: 62,
      lowest_hour: '2026-12-17T15:00',
      lowest_pm25: 26,
      spike_hours: [],
      summary: 'PM2.5 is projected to ease across the day.',
    },
  });
  assert.equal(elderHindiResponse.language, 'hi');
  assert.match(elderHindiResponse.answer, /बुजुर्ग/);
});
