import { PutMetricDataCommand, StandardUnit } from '@aws-sdk/client-cloudwatch';
import { getCloudWatchClient } from '../utils/awsClients.js';

export type MetricName =
  | 'AirQualityCacheHit'
  | 'AirQualityCacheMiss'
  | 'AlertsEvaluated'
  | 'AlertsTriggered'
  | 'AssistantQueries';

export function isCloudWatchMetricsEnabled(): boolean {
  return process.env.ENABLE_CLOUDWATCH_METRICS === 'true' || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);
}

/**
 * Publishes lightweight operational metrics to Amazon CloudWatch when enabled/in AWS Lambda.
 * Emits structured JSON log lines locally and never throws on metric emission errors.
 */
export async function recordMetric(name: MetricName, value = 1): Promise<void> {
  const namespace = process.env.CLOUDWATCH_NAMESPACE?.trim() || 'ClearAirWindow';
  console.info(JSON.stringify({ level: 'metric', namespace, metric: name, value }));

  if (!isCloudWatchMetricsEnabled()) return;

  try {
    await getCloudWatchClient().send(
      new PutMetricDataCommand({
        Namespace: namespace,
        MetricData: [
          {
            MetricName: name,
            Value: value,
            Unit: StandardUnit.Count,
            Timestamp: new Date(),
          },
        ],
      })
    );
  } catch (err) {
    console.warn(
      JSON.stringify({
        level: 'warn',
        msg: 'CloudWatch PutMetricData skipped',
        metric: name,
        error: err instanceof Error ? err.message : String(err),
      })
    );
  }
}
