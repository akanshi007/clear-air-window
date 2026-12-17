import { useEffect, useId, useState } from 'react';
import {
  BellPlus,
  BellRing,
  CheckCircle2,
  Clock,
  Info,
  Lock,
  Mail,
  MessageSquare,
  Play,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useAppContext } from '../contexts/AppContext';
import {
  createAlertRule,
  deleteAlertRule,
  evaluateUserAlerts,
  fetchAlerts,
} from '../services/apiClient';
import type {
  AlertCondition,
  AlertEvaluationItem,
  AlertPollutant,
  AlertRule,
  LocationPoint,
} from '../types/api';

interface AwsAlertsPanelProps {
  location: LocationPoint;
  defaultThreshold?: number;
}

const QUICK_ACTIVITIES = [
  'Morning Walk',
  'Jogging',
  'Cycling',
  'Kids Outdoor Play',
  'Evening Party',
];

function formatClock12Short(hhmm: string): string {
  const [hStr, mStr = '00'] = hhmm.split(':');
  const h = Number(hStr);
  if (!Number.isFinite(h)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${suffix}`;
}

function sendBrowserNotification(ev: AlertEvaluationItem) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  const activity = ev.activity_name?.trim() || 'your activity';
  const title =
    ev.condition === 'below'
      ? `Right time for ${activity} in ${ev.location_name}!`
      : `Air Alert in ${ev.location_name}`;
  new Notification(title, { body: ev.message });
}

export function AwsAlertsPanel({ location, defaultThreshold = 150 }: AwsAlertsPanelProps) {
  const { userProfile, accountUserId, setLoginModalOpen, setAlertEvaluations } = useAppContext();

  const activityId = useId();
  const conditionId = useId();
  const pollutantId = useId();
  const thresholdId = useId();
  const startTimeId = useId();
  const endTimeId = useId();
  const emailId = useId();
  const mobileId = useId();

  const [alerts, setAlerts] = useState<AlertRule[]>([]);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [smsConfigured, setSmsConfigured] = useState(false);
  const [showSetupHelp, setShowSetupHelp] = useState(false);

  const [activityName, setActivityName] = useState('Morning Walk');
  const [condition, setCondition] = useState<AlertCondition>('below');
  const [pollutant, setPollutant] = useState<AlertPollutant>('us_aqi');
  const [threshold, setThreshold] = useState<number>(defaultThreshold);
  const [useTimeSlot, setUseTimeSlot] = useState(true);
  const [timeStart, setTimeStart] = useState('06:00');
  const [timeEnd, setTimeEnd] = useState('09:00');
  const [destination, setDestination] = useState(userProfile?.email ?? '');
  const [mobile, setMobile] = useState(userProfile?.mobile ?? '');
  const [saving, setSaving] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluations, setEvaluations] = useState<AlertEvaluationItem[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  useEffect(() => {
    setThreshold(defaultThreshold);
  }, [defaultThreshold]);

  useEffect(() => {
    if (!userProfile || !accountUserId) {
      setAlerts([]);
      setEvaluations([]);
      setStatusMessage(null);
      setDestination('');
      setMobile('');
      return;
    }

    setDestination(userProfile.email);
    setMobile(userProfile.mobile ?? '');
    setStatusMessage(null);

    let active = true;
    void fetchAlerts(accountUserId)
      .then((res) => {
        if (!active) return;
        setAlerts(res.alerts);
        setEmailConfigured(Boolean(res.email_configured || res.sns_configured));
        setSmsConfigured(Boolean(res.sms_configured));
      })
      .catch(() => {
        if (active) setAlerts([]);
      });

    return () => {
      active = false;
    };
  }, [userProfile, accountUserId]);

  function handlePollutantChange(next: AlertPollutant) {
    setPollutant(next);
    if (next === 'us_aqi' && threshold === 60) {
      setThreshold(150);
    } else if ((next === 'pm2_5' || next === 'pm10') && threshold === 150) {
      setThreshold(60);
    }
  }

  async function handleEnableBrowserNotifications() {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const result = await Notification.requestPermission();
    setNotifPermission(result);
  }

  async function handleCreateAlert(e: React.FormEvent) {
    e.preventDefault();
    if (!userProfile || !accountUserId) {
      setLoginModalOpen(true);
      return;
    }
    setSaving(true);
    setStatusMessage(null);
    try {
      const res = await createAlertRule({
        user_id: accountUserId,
        location_name: location.name,
        lat: location.lat,
        lon: location.lon,
        pollutant,
        condition,
        activity_name: activityName.trim() || 'Outdoor Activity',
        time_window_start: useTimeSlot ? timeStart : undefined,
        time_window_end: useTimeSlot ? timeEnd : undefined,
        threshold,
        notification_destination: destination.trim() || userProfile.email,
        mobile_destination: mobile.trim() || userProfile.mobile || undefined,
      });
      setAlerts((prev) => [res.alert, ...prev]);
      if (res.email_configured !== undefined) setEmailConfigured(res.email_configured);
      if (res.sms_configured !== undefined) setSmsConfigured(res.sms_configured);

      if (res.initial_evaluation) {
        const nextEvals = [
          res.initial_evaluation,
          ...evaluations.filter((ev) => ev.alert_id !== res.initial_evaluation?.alert_id),
        ];
        setEvaluations(nextEvals);
        setAlertEvaluations(nextEvals);
        if (res.initial_evaluation.triggered) {
          sendBrowserNotification(res.initial_evaluation);
        }
        setStatusMessage(
          res.initial_evaluation.delivery_note ||
            (res.initial_evaluation.email_published || res.initial_evaluation.sms_published
              ? 'Alert matched and dispatched to your contact channels!'
              : 'Time-slot alert saved to your account.')
        );
      } else {
        setStatusMessage('Activity time-slot alert saved to your account.');
      }
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to create alert.');
    } finally {
      setSaving(false);
    }
  }

  async function handleEvaluateAll() {
    if (!userProfile || !accountUserId) {
      setLoginModalOpen(true);
      return;
    }
    setEvaluating(true);
    setStatusMessage(null);
    try {
      const res = await evaluateUserAlerts(accountUserId);
      setEvaluations(res.evaluations);
      setAlertEvaluations(res.evaluations);
      if (res.email_configured !== undefined) setEmailConfigured(res.email_configured);
      if (res.sms_configured !== undefined) setSmsConfigured(res.sms_configured);
      const triggered = res.evaluations.filter((ev) => ev.triggered);
      triggered.forEach(sendBrowserNotification);
      const firstNote = triggered.find((t) => t.delivery_note)?.delivery_note;
      setStatusMessage(
        triggered.length > 0
          ? firstNote || `${triggered.length} right-time alert(s) triggered out of ${res.evaluated_count} rule(s)!`
          : `Checked ${res.evaluated_count} rule(s) — waiting for your target AQI window.`
      );
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setEvaluating(false);
    }
  }

  async function handleDelete(alertId: string) {
    if (!accountUserId) return;
    await deleteAlertRule(alertId, accountUserId);
    setAlerts((prev) => prev.filter((a) => a.alert_id !== alertId));
    const nextEvals = evaluations.filter((e) => e.alert_id !== alertId);
    setEvaluations(nextEvals);
    setAlertEvaluations(nextEvals);
  }

  // Mandatory sign-in gate when signed out
  if (!userProfile || !accountUserId) {
    return (
      <section
        aria-label="Activity notification alerts sign in required"
        className="rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Sign In Required for Time-Slot Alerts · {location.name}
              </h3>
              <p className="max-w-xl text-xs leading-relaxed text-[var(--text-secondary)]">
                Sign in with your Name, Mobile Number &amp; Email or Google ID to schedule time-slot AQI alerts for Gmail and SMS on your devices. When signed out, no notifications are visible.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLoginModalOpen(true)}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[12px] bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)] shadow-sm transition hover:bg-[var(--accent-hover)]"
          >
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            Sign In / Google ID
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Activity notification alerts"
      className="rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Time-Slot Activity Alerts (Gmail &amp; SMS) · {location.name}
            </h3>
            <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
              {userProfile.first_name} ({userProfile.email})
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Pick any time slot (e.g. 6:00 AM – 9:00 AM) and desired AQI goal (e.g. below 150) to send SMS &amp; Gmail notifications automatically when forecast hours in that slot match.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {notifPermission !== 'unsupported' && notifPermission !== 'granted' && (
            <button
              type="button"
              onClick={() => void handleEnableBrowserNotifications()}
              className="inline-flex h-8 items-center gap-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)]"
            >
              <BellRing className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              Enable Browser Alerts
            </button>
          )}

          <button
            type="button"
            onClick={handleEvaluateAll}
            disabled={evaluating || alerts.length === 0}
            className="inline-flex h-8 items-center gap-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            {evaluating ? 'Checking...' : 'Check Now'}
          </button>
        </div>
      </div>

      {/* Live Channel Diagnostics Banner */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-3.5 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            Gmail / Email:{' '}
            <strong className={emailConfigured ? 'text-[var(--low-text)]' : 'text-[var(--text-primary)]'}>
              {emailConfigured ? 'Live Connected' : 'Local Preview (needs backend/.env)'}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MessageSquare className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            SMS (Amazon SNS):{' '}
            <strong className={smsConfigured ? 'text-[var(--low-text)]' : 'text-[var(--text-primary)]'}>
              {smsConfigured ? 'Live Connected' : 'Local Preview (needs AWS SNS keys)'}
            </strong>
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowSetupHelp((v) => !v)}
          className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
        >
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
          {showSetupHelp ? 'Hide Setup Guide' : 'Connect Real Gmail & SMS'}
        </button>
      </div>

      {showSetupHelp && (
        <div className="mt-2 space-y-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] p-3.5 text-xs text-[var(--text-secondary)]">
          <p className="font-semibold text-[var(--text-primary)]">
            How to send real emails directly to Gmail &amp; SMS to phones:
          </p>
          <p>
            1. Create <code>backend/.env</code> (copy from <code>backend/.env.example</code>) and restart the backend server.
          </p>
          <p>
            2. <strong>Direct Gmail delivery:</strong> Set <code>SMTP_USER=yourgmail@gmail.com</code> and <code>SMTP_PASS=your_16_char_app_password</code> (from Google Account → Security → App passwords).
          </p>
          <p>
            3. <strong>SMS on phones via Amazon SNS:</strong> Set <code>AWS_ACCESS_KEY_ID</code>, <code>AWS_SECRET_ACCESS_KEY</code>, <code>AWS_REGION=ap-south-1</code>, and optionally <code>ALERTS_SNS_TOPIC_ARN</code>.
          </p>
        </div>
      )}

      {/* Quick Activity Chips */}
      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-medium text-[var(--text-muted)]">Quick activity:</span>
        {QUICK_ACTIVITIES.map((act) => (
          <button
            key={act}
            type="button"
            onClick={() => setActivityName(act)}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
              activityName === act
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {act}
          </button>
        ))}
      </div>

      <form onSubmit={handleCreateAlert} className="mt-4 space-y-3.5">
        <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-3">
            <label
              htmlFor={activityId}
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              Activity
            </label>
            <input
              id={activityId}
              type="text"
              value={activityName}
              onChange={(e) => setActivityName(e.target.value)}
              placeholder="Morning Walk"
              className="h-9 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-2.5 text-xs text-[var(--text-primary)]"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor={conditionId}
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              Notify Me When
            </label>
            <select
              id={conditionId}
              value={condition}
              onChange={(e) => setCondition(e.target.value as AlertCondition)}
              className="h-9 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="below">Drops below (Right time!)</option>
              <option value="above">Rises above (Caution)</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor={pollutantId}
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              Metric
            </label>
            <select
              id={pollutantId}
              value={pollutant}
              onChange={(e) => handlePollutantChange(e.target.value as AlertPollutant)}
              className="h-9 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="us_aqi">US AQI</option>
              <option value="pm2_5">PM2.5 (µg/m³)</option>
              <option value="pm10">PM10 (µg/m³)</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor={thresholdId}
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              Target AQI Level
            </label>
            <input
              id={thresholdId}
              type="number"
              min={5}
              max={500}
              required
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="h-9 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-2.5 text-xs text-[var(--text-primary)] tabular-nums"
            />
          </div>
        </div>

        {/* Preferred Time Slot Picker */}
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-3">
          <div className="space-y-1">
            <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <Clock className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
              Time Slot Window
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setUseTimeSlot(false)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  !useTimeSlot
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                Anytime Now
              </button>
              <button
                type="button"
                onClick={() => {
                  setUseTimeSlot(true);
                  setTimeStart('06:00');
                  setTimeEnd('09:00');
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  useTimeSlot && timeStart === '06:00' && timeEnd === '09:00'
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                6–9 AM
              </button>
              <button
                type="button"
                onClick={() => {
                  setUseTimeSlot(true);
                  setTimeStart('16:00');
                  setTimeEnd('19:00');
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  useTimeSlot && timeStart === '16:00' && timeEnd === '19:00'
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                4–7 PM
              </button>
            </div>
          </div>

          {useTimeSlot && (
            <div className="flex flex-wrap items-end gap-2.5">
              <div>
                <label
                  htmlFor={startTimeId}
                  className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  From Time
                </label>
                <input
                  id={startTimeId}
                  type="time"
                  required={useTimeSlot}
                  value={timeStart}
                  onChange={(e) => setTimeStart(e.target.value)}
                  className="h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label
                  htmlFor={endTimeId}
                  className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  To Time
                </label>
                <input
                  id={endTimeId}
                  type="time"
                  required={useTimeSlot}
                  value={timeEnd}
                  onChange={(e) => setTimeEnd(e.target.value)}
                  className="h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]"
                />
              </div>
            </div>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-4">
            <label
              htmlFor={mobileId}
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              SMS Mobile Number (Any Device)
            </label>
            <input
              id={mobileId}
              type="tel"
              autoComplete="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="+91 98765 43210"
              className="h-9 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <div className="sm:col-span-5">
            <label
              htmlFor={emailId}
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              Gmail / Email Address
            </label>
            <input
              id={emailId}
              type="email"
              required
              autoComplete="email"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="you@gmail.com"
              className="h-9 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              <BellPlus className="h-3.5 w-3.5" aria-hidden="true" />
              {saving ? 'Saving...' : 'Save Slot Alert'}
            </button>
          </div>
        </div>
      </form>

      {statusMessage && (
        <p aria-live="polite" className="mt-3 flex items-center gap-1.5 text-xs text-[var(--accent)]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </p>
      )}

      {/* Triggered eye-catching inline alert cards */}
      {evaluations.some((ev) => ev.triggered) && (
        <div className="mt-4 space-y-2.5">
          {evaluations
            .filter((ev) => ev.triggered)
            .map((ev) => {
              const isRightTime = ev.condition === 'below';
              return (
                <div
                  key={`preview-${ev.alert_id}`}
                  className={`rounded-2xl border p-4 ${
                    isRightTime
                      ? 'border-[var(--low-border)] bg-[var(--mint-gradient)]'
                      : 'border-[var(--high-border)] bg-[var(--high-bg)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                        isRightTime ? 'text-[var(--low-text)]' : 'text-[var(--high-text)]'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      {ev.message}
                    </span>
                    <div className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3 w-3" aria-hidden="true" />
                        SMS {ev.sms_published ? 'sent' : 'preview'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3 w-3" aria-hidden="true" />
                        Gmail {ev.email_published ? 'sent' : 'preview'}
                      </span>
                    </div>
                  </div>
                  {ev.delivery_note && (
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">{ev.delivery_note}</p>
                  )}
                  {ev.preview_text && (
                    <p className="mt-2 whitespace-pre-line text-xs text-[var(--text-secondary)]">
                      {ev.preview_text}
                    </p>
                  )}
                </div>
              );
            })}
        </div>
      )}

      {alerts.length > 0 && (
        <ul className="mt-4 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]">
          {alerts.map((rule) => {
            const evalItem = evaluations.find((ev) => ev.alert_id === rule.alert_id);
            const op = (rule.condition ?? 'above') === 'below' ? '<' : '>';
            const slotStr =
              rule.time_window_start && rule.time_window_end
                ? `${formatClock12Short(rule.time_window_start)} – ${formatClock12Short(rule.time_window_end)}`
                : 'Anytime';
            return (
              <li
                key={rule.alert_id}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
              >
                <div className="space-y-0.5">
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {rule.activity_name || 'Activity'} · {rule.location_name}
                    </span>{' '}
                    <span className="text-[var(--text-secondary)]">
                      · {rule.pollutant === 'us_aqi' ? 'US AQI' : rule.pollutant.toUpperCase()} {op}{' '}
                      {rule.threshold} · Slot: {slotStr}
                    </span>
                    {evalItem && (
                      <span
                        className={`ml-2 font-semibold ${
                          evalItem.triggered
                            ? evalItem.condition === 'below'
                              ? 'text-[var(--low-text)]'
                              : 'text-[var(--high-text)]'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        [{evalItem.triggered ? 'Matched' : 'Waiting'}:{' '}
                        {evalItem.current_value !== null ? evalItem.current_value.toFixed(1) : 'N/A'}]
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Gmail/Email: {rule.notification_destination}
                    {rule.mobile_destination ? ` · SMS: ${rule.mobile_destination}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(rule.alert_id)}
                  aria-label={`Delete alert for ${rule.activity_name || rule.location_name}`}
                  className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--high-text)]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
