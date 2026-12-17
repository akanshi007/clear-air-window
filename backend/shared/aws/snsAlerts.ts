import { PublishCommand, SubscribeCommand } from '@aws-sdk/client-sns';
import type { AlertRule } from '../types/domain.js';
import { getSnsClient } from '../utils/awsClients.js';

export interface SnsSubscriptionOutcome {
  mode: 'sns' | 'local';
  subscriptionArn: string | null;
}

export function getAlertsTopicArn(): string | undefined {
  return process.env.ALERTS_SNS_TOPIC_ARN?.trim() || undefined;
}

export async function subscribeDestinationToSns(destination: string): Promise<SnsSubscriptionOutcome> {
  const topicArn = getAlertsTopicArn();
  if (!topicArn) {
    return { mode: 'local', subscriptionArn: null };
  }

  const trimmed = destination.trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  const protocol = isEmail ? 'email' : 'sms';

  try {
    const res = await getSnsClient().send(
      new SubscribeCommand({
        TopicArn: topicArn,
        Protocol: protocol,
        Endpoint: trimmed,
        ReturnSubscriptionArn: true,
      })
    );
    return {
      mode: 'sns',
      subscriptionArn: res.SubscriptionArn ?? 'pending-confirmation',
    };
  } catch (err) {
    console.warn(
      JSON.stringify({
        level: 'warn',
        msg: 'SNS subscribe failed; falling back to local alert rule',
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return { mode: 'local', subscriptionArn: null };
  }
}

export async function publishAlertToSns(alert: AlertRule, currentValue: number): Promise<boolean> {
  const topicArn = getAlertsTopicArn();
  if (!topicArn) return false;

  const unit = alert.pollutant === 'us_aqi' ? 'US AQI' : 'µg/m³';
  const metricLabel =
    alert.pollutant === 'pm2_5' ? 'PM2.5' : alert.pollutant === 'pm10' ? 'PM10' : 'US AQI';
  const subject = `Clear Air Window Alert: ${metricLabel} threshold crossed in ${alert.location_name}`;
  const message = [
    `Clear Air Window — Pollution Threshold Alert`,
    `Location: ${alert.location_name} (${alert.lat.toFixed(2)}, ${alert.lon.toFixed(2)})`,
    `Metric: ${metricLabel}`,
    `Current model reading: ${currentValue.toFixed(1)} ${unit}`,
    `Configured threshold: ${alert.threshold} ${unit}`,
    `Time (UTC): ${new Date().toISOString()}`,
    `Source: Open-Meteo Air Quality Model (not a medical guarantee).`,
  ].join('\n');

  try {
    await getSnsClient().send(
      new PublishCommand({
        TopicArn: topicArn,
        Subject: subject.slice(0, 100),
        Message: message,
      })
    );
    return true;
  } catch (err) {
    console.warn(
      JSON.stringify({
        level: 'warn',
        msg: 'SNS publish failed',
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return false;
  }
}
