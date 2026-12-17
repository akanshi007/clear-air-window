import { randomUUID } from 'node:crypto';
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import {
  getAlertsTopicArn,
  hasAwsSmsConfig,
  hasSmtpEmailConfig,
  subscribeDestinationToSns,
} from '../../shared/aws/snsAlerts.js';
import { evaluateAlertRules } from '../../shared/services/airQualityService.js';
import { getAlertsStore } from '../../shared/store/alertsStore.js';
import type { AlertPollutant, AlertRule } from '../../shared/types/domain.js';
import { errorResponse, okResponse } from '../../shared/utils/response.js';
import { parseCoordinates, parseUserId, ValidationError } from '../../shared/utils/validation.js';

const VALID_POLLUTANTS = new Set<AlertPollutant>(['pm2_5', 'pm10', 'us_aqi']);

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const store = getAlertsStore();
    const method = (
      event.httpMethod ||
      (event as unknown as { requestContext?: { http?: { method?: string } } }).requestContext?.http?.method ||
      'GET'
    ).toUpperCase();
    const path = event.path || '';
    const query = event.queryStringParameters ?? {};

    if (method === 'GET') {
      const userId = parseUserId(query.user_id);
      const alerts = await store.listByUser(userId);
      return okResponse(
        {
          alerts,
          storage_mode: store.mode,
          sns_configured: Boolean(getAlertsTopicArn()),
          email_configured: hasSmtpEmailConfig() || Boolean(getAlertsTopicArn()),
          sms_configured: hasAwsSmsConfig(),
        },
        {
          source: store.mode === 'dynamodb' ? 'Amazon DynamoDB (Alerts)' : 'In-Memory Alerts Store',
          data_type: 'system',
          fetched_at: new Date().toISOString(),
          cache_hit: false,
          stale: false,
        }
      );
    }

    if (method === 'POST' && path.endsWith('/evaluate')) {
      const userId = parseUserId(query.user_id);
      const rules = await store.listByUser(userId);
      const evaluations = await evaluateAlertRules(rules);
      return okResponse(
        {
          evaluated_count: evaluations.length,
          triggered_count: evaluations.filter((e) => e.triggered).length,
          evaluations,
          sns_configured: Boolean(getAlertsTopicArn()),
          email_configured: hasSmtpEmailConfig() || Boolean(getAlertsTopicArn()),
          sms_configured: hasAwsSmsConfig(),
        },
        {
          source: process.env.ALERTS_SNS_TOPIC_ARN?.trim()
            ? 'Amazon SNS + Open-Meteo Threshold Evaluator'
            : 'Open-Meteo Threshold Evaluator (Local Mode)',
          data_type: 'system',
          fetched_at: new Date().toISOString(),
          cache_hit: false,
          stale: false,
        }
      );
    }

    if (method === 'POST') {
      let body: Record<string, unknown>;
      try {
        body = event.body ? (JSON.parse(event.body) as Record<string, unknown>) : {};
      } catch {
        throw new ValidationError('INVALID_JSON', 'Request body must be valid JSON.');
      }

      const userId = parseUserId(typeof body.user_id === 'string' ? body.user_id : query.user_id);
      const { lat, lon } = parseCoordinates(
        body.lat !== undefined ? String(body.lat) : undefined,
        body.lon !== undefined ? String(body.lon) : undefined
      );
      const locationName =
        typeof body.location_name === 'string' && body.location_name.trim()
          ? body.location_name.trim()
          : `Location (${lat.toFixed(2)}, ${lon.toFixed(2)})`;

      const pollutant =
        typeof body.pollutant === 'string' && VALID_POLLUTANTS.has(body.pollutant as AlertPollutant)
          ? (body.pollutant as AlertPollutant)
          : 'pm2_5';

      const threshold = Number(body.threshold);
      if (!Number.isFinite(threshold) || threshold < 5 || threshold > 500) {
        throw new ValidationError('INVALID_THRESHOLD', 'Threshold must be a finite number between 5 and 500.');
      }

      const destination =
        typeof body.notification_destination === 'string' && body.notification_destination.trim()
          ? body.notification_destination.trim()
          : 'in-app';
      const mobileDestination =
        typeof body.mobile_destination === 'string' && body.mobile_destination.trim()
          ? body.mobile_destination.trim()
          : undefined;
      const condition = body.condition === 'below' ? 'below' : 'above';
      const activityName =
        typeof body.activity_name === 'string' && body.activity_name.trim()
          ? body.activity_name.trim().slice(0, 60)
          : undefined;

      const CLOCK_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
      const rawStart = typeof body.time_window_start === 'string' ? body.time_window_start.trim() : '';
      const rawEnd = typeof body.time_window_end === 'string' ? body.time_window_end.trim() : '';
      let timeWindowStart: string | undefined;
      let timeWindowEnd: string | undefined;
      if (rawStart || rawEnd) {
        if (!CLOCK_RE.test(rawStart) || !CLOCK_RE.test(rawEnd)) {
          throw new ValidationError(
            'INVALID_TIME_WINDOW',
            'Both time_window_start and time_window_end must use 24-hour HH:MM format (e.g. 06:00 and 09:00).'
          );
        }
        timeWindowStart = rawStart;
        timeWindowEnd = rawEnd;
      }

      const snsOutcome =
        destination !== 'in-app' || mobileDestination
          ? await subscribeDestinationToSns(
              destination !== 'in-app' ? destination : undefined,
              mobileDestination
            )
          : { mode: 'local' as const, emailSubscriptionArn: null, smsSubscriptionArn: null };

      const rule: AlertRule = {
        alert_id: randomUUID(),
        user_id: userId,
        location_name: locationName,
        lat,
        lon,
        pollutant,
        condition,
        activity_name: activityName,
        time_window_start: timeWindowStart,
        time_window_end: timeWindowEnd,
        threshold: Math.round(threshold),
        enabled: body.enabled === undefined ? true : Boolean(body.enabled),
        notification_destination: destination,
        mobile_destination: mobileDestination,
        sns_subscription_arn: snsOutcome.emailSubscriptionArn,
        sms_subscription_arn: snsOutcome.smsSubscriptionArn,
        last_triggered_at: null,
        created_at: new Date().toISOString(),
      };

      await store.put(rule);
      const evaluation = await evaluateAlertRules([rule]);

      return okResponse(
        {
          alert: rule,
          sns_mode: snsOutcome.mode,
          initial_evaluation: evaluation[0] ?? null,
          storage_mode: store.mode,
          email_configured: hasSmtpEmailConfig() || Boolean(getAlertsTopicArn()),
          sms_configured: hasAwsSmsConfig(),
        },
        {
          source:
            snsOutcome.mode === 'sns'
              ? 'Amazon DynamoDB + Amazon SNS'
              : 'Clear Air Window Alerts (SNS-Ready)',
          data_type: 'system',
          fetched_at: rule.created_at,
          cache_hit: false,
          stale: false,
        },
        201
      );
    }

    if (method === 'DELETE') {
      const userId = parseUserId(query.user_id);
      const alertId = query.alert_id?.trim();
      if (!alertId) {
        throw new ValidationError('MISSING_ALERT_ID', 'Query parameter "alert_id" is required.');
      }
      const deleted = await store.delete(userId, alertId);
      return okResponse(
        { deleted, alert_id: alertId },
        {
          source: store.mode === 'dynamodb' ? 'Amazon DynamoDB (Alerts)' : 'In-Memory Alerts Store',
          data_type: 'system',
          fetched_at: new Date().toISOString(),
          cache_hit: false,
          stale: false,
        }
      );
    }

    throw new ValidationError('METHOD_NOT_ALLOWED', `Unsupported method ${method}`, 405);
  } catch (err) {
    return errorResponse(err);
  }
}
