import { PublishCommand, SubscribeCommand } from '@aws-sdk/client-sns';
import nodemailer from 'nodemailer';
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
  emailProvider: 'gmail-smtp' | 'amazon-sns' | 'local';
  smsProvider: 'amazon-sns' | 'local';
  deliveryNote: string;
  previewText: string;
}

export function getAlertsTopicArn(): string | undefined {
  return process.env.ALERTS_SNS_TOPIC_ARN?.trim() || undefined;
}

export function hasSmtpEmailConfig(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
}

export function hasAwsSmsConfig(): boolean {
  if (getAlertsTopicArn()) return true;
  if (process.env.AWS_ACCESS_KEY_ID?.trim() && process.env.AWS_SECRET_ACCESS_KEY?.trim()) {
    return true;
  }
  return Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);
}

export function normalizeIndianPhone(raw?: string): string | null {
  if (!raw) return null;
  const digits = raw.replace(/[^\d+]/g, '');
  if (/^\+\d{10,15}$/.test(digits)) return digits;
  if (/^\d{10}$/.test(digits)) return `+91${digits}`;
  if (/^91\d{10}$/.test(digits)) return `+${digits}`;
  return null;
}

function formatSlotLabel(start?: string, end?: string): string | null {
  if (!start || !end) return null;
  const fmt = (hhmm: string) => {
    const [hStr, mStr = '00'] = hhmm.split(':');
    const h = Number(hStr);
    if (!Number.isFinite(h)) return hhmm;
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${mStr} ${suffix}`;
  };
  return `${fmt(start)} – ${fmt(end)}`;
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
          msg: 'SNS email subscribe failed; using local/SMTP fallback',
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
          msg: 'SNS SMS subscribe failed; direct SMS publish will still be attempted when enabled',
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

export function formatAlertMessage(
  alert: AlertRule,
  currentValue: number,
  matchedSlotNote?: string
): {
  subject: string;
  body: string;
  html: string;
} {
  const unit = alert.pollutant === 'us_aqi' ? 'US AQI' : 'µg/m³';
  const metricLabel =
    alert.pollutant === 'pm2_5' ? 'PM2.5' : alert.pollutant === 'pm10' ? 'PM10' : 'US AQI';
  const activity = alert.activity_name?.trim() || 'your outdoor activity';
  const slotLabel = formatSlotLabel(alert.time_window_start, alert.time_window_end);
  const slotSuffix = slotLabel ? ` (${slotLabel})` : '';
  const isBelow = (alert.condition ?? 'above') === 'below';

  if (isBelow) {
    const subject = `Right time for ${activity}${slotSuffix} in ${alert.location_name}! (${metricLabel}: ${Math.round(currentValue)})`;
    const lines = [
      `Clear Air Window — Right Time Alert!`,
      `Good news! ${slotLabel ? `During ${slotLabel}, air quality looks ready` : 'Now is a great time'} for ${activity} in ${alert.location_name}.`,
      `${metricLabel} is ${currentValue.toFixed(1)} ${unit}, which is below your ${alert.threshold} ${unit} goal.`,
      matchedSlotNote ? matchedSlotNote : '',
      `Open Clear Air Window to check hourly details & weather.`,
    ].filter(Boolean);
    const body = lines.join('\n');
    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border-radius:16px;border:1px solid #86efac;background:#f0fdf4;color:#101d2b;">
        <p style="margin:0 0 8px;font-size:12px;font-weight:700;color:#15803d;text-transform:uppercase;">Clear Air Window · Right Time Alert</p>
        <h2 style="margin:0 0 12px;font-size:20px;">Great time for ${activity}${slotSuffix}!</h2>
        <p style="margin:0 0 10px;font-size:14px;line-height:1.6;">${lines[1]}</p>
        <p style="margin:0 0 12px;font-size:14px;font-weight:600;">${lines[2]}</p>
        ${matchedSlotNote ? `<p style="margin:0 0 12px;font-size:13px;color:#166534;">${matchedSlotNote}</p>` : ''}
        <p style="margin:0;font-size:12px;color:#475569;">Forecast data from Open-Meteo (US EPA AQI).</p>
      </div>`;
    return { subject, body, html };
  }

  const subject = `Air Alert: ${metricLabel} crossed ${alert.threshold} in ${alert.location_name}${slotSuffix}`;
  const lines = [
    `Clear Air Window — Air Quality Alert`,
    `Heads up for ${activity}${slotSuffix} in ${alert.location_name}.`,
    `${metricLabel} is ${currentValue.toFixed(1)} ${unit}, above your ${alert.threshold} ${unit} limit.`,
    matchedSlotNote ? matchedSlotNote : '',
    `Consider waiting for a cleaner upcoming window on Clear Air Window.`,
  ].filter(Boolean);
  const body = lines.join('\n');
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border-radius:16px;border:1px solid #fecaca;background:#fef2f2;color:#101d2b;">
      <p style="margin:0 0 8px;font-size:12px;font-weight:700;color:#b91c1c;text-transform:uppercase;">Clear Air Window · Air Quality Alert</p>
      <h2 style="margin:0 0 12px;font-size:20px;">Heads up for ${activity}${slotSuffix}</h2>
      <p style="margin:0 0 10px;font-size:14px;line-height:1.6;">${lines[2]}</p>
      ${matchedSlotNote ? `<p style="margin:0 0 12px;font-size:13px;color:#991b1b;">${matchedSlotNote}</p>` : ''}
      <p style="margin:0;font-size:12px;color:#475569;">Consider rescheduling to a cleaner upcoming hour.</p>
    </div>`;
  return { subject, body, html };
}

export async function publishAlertToSns(
  alert: AlertRule,
  currentValue: number,
  matchedSlotNote?: string
): Promise<SnsPublishOutcome> {
  const topicArn = getAlertsTopicArn();
  const { subject, body, html } = formatAlertMessage(alert, currentValue, matchedSlotNote);
  const normalizedPhone = normalizeIndianPhone(alert.mobile_destination);
  const cleanEmail = alert.notification_destination?.trim();
  const hasValidEmail = Boolean(cleanEmail && cleanEmail !== 'in-app' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail));

  let emailPublished = false;
  let emailProvider: SnsPublishOutcome['emailProvider'] = 'local';
  let smsPublished = false;
  let smsProvider: SnsPublishOutcome['smsProvider'] = 'local';
  const notes: string[] = [];

  if (alert.notification_destination === 'in-app' && !normalizedPhone) {
    return {
      emailPublished: false,
      smsPublished: false,
      emailProvider: 'local',
      smsProvider: 'local',
      deliveryNote: 'Active inside the Clear Air Window web application.',
      previewText: body,
    };
  }

  // 1. Direct Gmail / SMTP delivery when configured in backend/.env
  if (hasValidEmail && hasSmtpEmailConfig()) {
    try {
      const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
      const port = Number(process.env.SMTP_PORT || 465);
      const user = process.env.SMTP_USER!.trim();
      const pass = process.env.SMTP_PASS!.trim();

      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });

      await transporter.sendMail({
        from: `"Clear Air Window" <${user}>`,
        to: cleanEmail,
        subject,
        text: body,
        html,
      });

      emailPublished = true;
      emailProvider = 'gmail-smtp';
      notes.push(`Email sent directly to ${cleanEmail}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(JSON.stringify({ level: 'warn', msg: 'SMTP email send failed', error: msg }));
      notes.push(`SMTP email error: ${msg}`);
    }
  } else if (topicArn) {
    // 2. Fall back to Amazon SNS Topic publish if SNS Topic ARN is configured
    try {
      await getSnsClient().send(
        new PublishCommand({
          TopicArn: topicArn,
          Subject: subject.slice(0, 100),
          Message: body,
        })
      );
      emailPublished = true;
      emailProvider = 'amazon-sns';
      notes.push('Email published via Amazon SNS topic (requires SNS email confirmation click)');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(JSON.stringify({ level: 'warn', msg: 'SNS topic publish failed', error: msg }));
      notes.push(`Amazon SNS email error: ${msg}`);
    }
  } else if (hasValidEmail) {
    notes.push('Email in local preview — set SMTP_USER & SMTP_PASS (Gmail App Password) or ALERTS_SNS_TOPIC_ARN in backend/.env to send directly to Gmail');
  }

  // 3. Direct Amazon SNS SMS publish to user's mobile number
  if (normalizedPhone) {
    if (hasAwsSmsConfig()) {
      try {
        await getSnsClient().send(
          new PublishCommand({
            PhoneNumber: normalizedPhone,
            Message: body,
          })
        );
        smsPublished = true;
        smsProvider = 'amazon-sns';
        notes.push(`SMS dispatched to ${normalizedPhone} via Amazon SNS`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(JSON.stringify({ level: 'warn', msg: 'SNS direct SMS publish failed', error: msg }));
        notes.push(`Amazon SNS SMS error: ${msg}`);
      }
    } else {
      notes.push('SMS in local preview — set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY & AWS_REGION in backend/.env to send live SMS via Amazon SNS');
    }
  }

  return {
    emailPublished,
    smsPublished,
    emailProvider,
    smsProvider,
    deliveryNote: notes.join(' · '),
    previewText: body,
  };
}
