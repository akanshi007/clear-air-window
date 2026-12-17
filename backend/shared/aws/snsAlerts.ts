import { PublishCommand, SubscribeCommand } from '@aws-sdk/client-sns';
import type { AlertRule } from '../types/domain.js';
import { getSnsClient } from '../utils/awsClients.js';

export interface SnsChannelOutcome {
  mode: 'sns' | 'local';
  emailSubscriptionArn: string | null;
  smsSubscriptionArn: string | null;
}

export interface SnsPublishOutcome {
  emailPublished: boolean;
  smsPublished: boolean;
  previewText: string;
}

export function getAlertsTopicArn(): string | undefined {
  return process.env.ALERTS_SNS_TOPIC_ARN?.trim() || undefined;
}

export function normalizeIndianPhone(raw?: string): string | null {
  if (!raw) return null;
  const digits = raw.replace(/[^\d+]/g, '');
  if (/^\+\d{10,15}$/.test(digits)) return digits;
  if (/^\d{10}$/.test(digits)) return `+91${digits}`;
  if (/^91\d{10}$/.test(digits)) return `+${digits}`;
  return null;
}

export async function subscribeDestinationToSns(
  emailDestination?: string,
  mobileDestination?: string
): Promise<SnsChannelOutcome> {
  const topicArn = getAlertsTopicArn();
  const cleanEmail = emailDestination?.trim();
  const normalizedPhone = normalizeIndianPhone(mobileDestination);

  if (!topicArn) {
    return { mode: 'local', emailSubscriptionArn: null, smsSubscriptionArn: null };
  }

  let emailArn: string | null = null;
  let smsArn: string | null = null;

  if (cleanEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    try {
      const res = await getSnsClient().send(
        new SubscribeCommand({
          TopicArn: topicArn,
          Protocol: 'email',
          Endpoint: cleanEmail,
          ReturnSubscriptionArn: true,
        })
      );
      emailArn = res.SubscriptionArn ?? 'pending-email-confirmation';
    } catch (err) {
      console.warn(
        JSON.stringify({
          level: 'warn',
          msg: 'SNS email subscribe failed; using local alert fallback',
          error: err instanceof Error ? err.message : String(err),
        })
      );
    }
  }

  if (normalizedPhone) {
    try {
      const res = await getSnsClient().send(
        new SubscribeCommand({
          TopicArn: topicArn,
          Protocol: 'sms',
          Endpoint: normalizedPhone,
          ReturnSubscriptionArn: true,
        })
      );
      smsArn = res.SubscriptionArn ?? 'subscribed-sms';
    } catch (err) {
      console.warn(
        JSON.stringify({
          level: 'warn',
          msg: 'SNS SMS subscribe failed; using local alert fallback',
          error: err instanceof Error ? err.message : String(err),
        })
      );
    }
  }

  return {
    mode: emailArn || smsArn ? 'sns' : 'local',
    emailSubscriptionArn: emailArn,
    smsSubscriptionArn: smsArn,
  };
}

export function formatAlertMessage(alert: AlertRule, currentValue: number): {
  subject: string;
  body: string;
} {
  const unit = alert.pollutant === 'us_aqi' ? 'US AQI' : 'µg/m³';
  const metricLabel =
    alert.pollutant === 'pm2_5' ? 'PM2.5' : alert.pollutant === 'pm10' ? 'PM10' : 'US AQI';
  const activity = alert.activity_name?.trim() || 'your outdoor activity';
  const isBelow = (alert.condition ?? 'above') === 'below';

  if (isBelow) {
    const subject = `Great time for ${activity} in ${alert.location_name}! (${metricLabel}: ${Math.round(currentValue)})`;
    const body = [
      `Clear Air Window — Right Time Alert!`,
      `Good news! Now is a great time for ${activity} in ${alert.location_name}.`,
      `${metricLabel} is currently ${currentValue.toFixed(1)} ${unit}, which is below your ${alert.threshold} ${unit} target.`,
      `Open Clear Air Window to check the full hourly window & weather details.`,
    ].join('\n');
    return { subject, body };
  }

  const subject = `Air Alert: ${metricLabel} crossed ${alert.threshold} in ${alert.location_name}`;
  const body = [
    `Clear Air Window — Air Quality Alert`,
    `Heads up for ${activity} in ${alert.location_name}.`,
    `${metricLabel} is currently ${currentValue.toFixed(1)} ${unit}, above your ${alert.threshold} ${unit} limit.`,
    `Consider waiting for a cleaner upcoming window on Clear Air Window.`,
  ].join('\n');
  return { subject, body };
}

export async function publishAlertToSns(
  alert: AlertRule,
  currentValue: number
): Promise<SnsPublishOutcome> {
  const topicArn = getAlertsTopicArn();
  const { subject, body } = formatAlertMessage(alert, currentValue);
  const normalizedPhone = normalizeIndianPhone(alert.mobile_destination);

  if (!topicArn) {
    return { emailPublished: false, smsPublished: false, previewText: body };
  }

  let emailPublished = false;
  let smsPublished = false;

  try {
    await getSnsClient().send(
      new PublishCommand({
        TopicArn: topicArn,
        Subject: subject.slice(0, 100),
        Message: body,
      })
    );
    emailPublished = true;
  } catch (err) {
    console.warn(
      JSON.stringify({
        level: 'warn',
        msg: 'SNS topic publish failed',
        error: err instanceof Error ? err.message : String(err),
      })
    );
  }

  if (normalizedPhone) {
    try {
      await getSnsClient().send(
        new PublishCommand({
          PhoneNumber: normalizedPhone,
          Message: body,
        })
      );
      smsPublished = true;
    } catch (err) {
      console.warn(
        JSON.stringify({
          level: 'warn',
          msg: 'SNS direct SMS publish failed',
          error: err instanceof Error ? err.message : String(err),
        })
      );
    }
  }

  return { emailPublished, smsPublished, previewText: body };
}
