import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { isCloudWatchMetricsEnabled } from '../../shared/aws/cloudwatchMetrics.js';
import { getAlertsTopicArn } from '../../shared/aws/snsAlerts.js';
import { getCacheStore } from '../../shared/cache/cacheStore.js';
import { getAlertsStore } from '../../shared/store/alertsStore.js';
import { getPreferencesStore } from '../../shared/store/preferencesStore.js';
import { okResponse } from '../../shared/utils/response.js';

export async function handler(_event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  const cacheStore = getCacheStore();
  const prefsStore = getPreferencesStore();
  const alertsStore = getAlertsStore();
  const timestamp = new Date().toISOString();

  return okResponse(
    {
      status: 'ok',
      cache_mode: cacheStore.mode,
      aws_integrations: {
        dynamodb_cache: cacheStore.mode,
        dynamodb_preferences: prefsStore.mode,
        dynamodb_alerts: alertsStore.mode,
        sns_alerts: getAlertsTopicArn() ? 'configured' : 'local-fallback',
        bedrock_assistant: process.env.BEDROCK_MODEL_ID?.trim() ? 'configured' : 'local-fallback',
        cloudwatch_metrics: isCloudWatchMetricsEnabled() ? 'enabled' : 'structured-logs-only',
        eventbridge_schedule: 'defined-in-sam',
      },
      timestamp,
    },
    {
      source: 'Clear Air Window AWS Backend',
      data_type: 'system',
      fetched_at: timestamp,
      cache_hit: false,
      stale: false,
    }
  );
}
