import { useEffect, useId, useState } from 'react';
import { BellPlus, CheckCircle2, Play, Trash2 } from 'lucide-react';
import {
  createAlertRule,
  deleteAlertRule,
  evaluateUserAlerts,
  fetchAlerts,
} from '../services/apiClient';
import type {
  AlertEvaluationItem,
  AlertPollutant,
  AlertRule,
  LocationPoint,
} from '../types/api';

interface AwsAlertsPanelProps {
  location: LocationPoint;
  defaultThreshold: number;
}

export function AwsAlertsPanel({ location, defaultThreshold }: AwsAlertsPanelProps) {
  const pollutantId = useId();
  const thresholdId = useId();
  const destinationId = useId();

  const [alerts, setAlerts] = useState<AlertRule[]>([]);
  const [storageMode, setStorageMode] = useState<string>('memory');
  const [snsConfigured, setSnsConfigured] = useState(false);
  const [pollutant, setPollutant] = useState<AlertPollutant>('pm2_5');
  const [threshold, setThreshold] = useState<number>(defaultThreshold);
  const [destination, setDestination] = useState('');
  const [saving, setSaving] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluations, setEvaluations] = useState<AlertEvaluationItem[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    setThreshold(defaultThreshold);
  }, [defaultThreshold]);

  useEffect(() => {
    void loadAlerts();
  }, []);

  async function loadAlerts() {
    try {
      const res = await fetchAlerts();
      setAlerts(res.alerts);
      setStorageMode(res.storage_mode);
      setSnsConfigured(res.sns_configured);
    } catch {
      // ignore initial error
    }
  }

  async function handleCreateAlert(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    try {
      const res = await createAlertRule({
        location_name: location.name,
        lat: location.lat,
        lon: location.lon,
        pollutant,
        threshold,
        notification_destination: destination.trim() || 'in-app',
      });
      setAlerts((prev) => [res.alert, ...prev]);
      setStorageMode(res.storage_mode);
      if (res.initial_evaluation) {
        setEvaluations([res.initial_evaluation]);
      }
      setStatusMessage(
        res.sns_mode === 'sns'
          ? 'Alert rule saved in DynamoDB and subscribed to Amazon SNS.'
          : 'Alert rule saved (SNS-ready; using local/in-app evaluation mode).'
      );
      setDestination('');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to create alert.');
    } finally {
      setSaving(false);
    }
  }

  async function handleEvaluateAll() {
    setEvaluating(true);
    setStatusMessage(null);
    try {
      const res = await evaluateUserAlerts();
      setEvaluations(res.evaluations);
      setStatusMessage(
        `Evaluated ${res.evaluated_count} rule(s): ${res.triggered_count} threshold(s) crossed.`
      );
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setEvaluating(false);
    }
  }

  async function handleDelete(alertId: string) {
    await deleteAlertRule(alertId);
    setAlerts((prev) => prev.filter((a) => a.alert_id !== alertId));
    setEvaluations((prev) => prev.filter((e) => e.alert_id !== alertId));
  }

  return (
    <section
      aria-label="AWS SNS and DynamoDB alert rules"
      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Threshold Alert Rules (Amazon SNS &amp; DynamoDB)
          </h3>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Store alert thresholds and evaluate live readings for {location.name}. Storage: {storageMode} · SNS:{' '}
            {snsConfigured ? 'Connected' : 'SNS-Ready (Local Mode)'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleEvaluateAll}
          disabled={evaluating || alerts.length === 0}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
          {evaluating ? 'Checking...' : 'Evaluate Rules'}
        </button>
      </div>

      <form onSubmit={handleCreateAlert} className="mt-4 grid gap-3 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-3">
          <label
            htmlFor={pollutantId}
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
          >
            Pollutant
          </label>
          <select
            id={pollutantId}
            value={pollutant}
            onChange={(e) => setPollutant(e.target.value as AlertPollutant)}
            className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-2.5 text-xs text-[var(--text-primary)]"
          >
            <option value="pm2_5">PM2.5 (µg/m³)</option>
            <option value="pm10">PM10 (µg/m³)</option>
            <option value="us_aqi">US AQI</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={thresholdId}
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
          >
            Threshold
          </label>
          <input
            id={thresholdId}
            type="number"
            min={5}
            max={500}
            required
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-2.5 text-xs text-[var(--text-primary)]"
          />
        </div>

        <div className="sm:col-span-4">
          <label
            htmlFor={destinationId}
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
          >
            SNS Email (Optional)
          </label>
          <input
            id={destinationId}
            type="email"
            autoComplete="email"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="you@example.com or leave blank"
            className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>

        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <BellPlus className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? 'Saving...' : 'Add Alert Rule'}
          </button>
        </div>
      </form>

      {statusMessage && (
        <p aria-live="polite" className="mt-3 flex items-center gap-1.5 text-xs text-[var(--accent)]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </p>
      )}

      {alerts.length > 0 && (
        <ul className="mt-4 divide-y divide-[var(--border-subtle)] rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]">
          {alerts.map((rule) => {
            const evalItem = evaluations.find((ev) => ev.alert_id === rule.alert_id);
            return (
              <li
                key={rule.alert_id}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {rule.location_name}
                  </span>{' '}
                  <span className="text-[var(--text-secondary)]">
                    · {rule.pollutant.toUpperCase()} &gt; {rule.threshold} · Target:{' '}
                    {rule.notification_destination}
                  </span>
                  {evalItem && (
                    <span
                      className={`ml-2 font-semibold ${
                        evalItem.triggered ? 'text-[var(--high-text)]' : 'text-[var(--low-text)]'
                      }`}
                    >
                      [{evalItem.triggered ? 'Triggered' : 'OK'}:{' '}
                      {evalItem.current_value !== null ? evalItem.current_value.toFixed(1) : 'N/A'}]
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(rule.alert_id)}
                  aria-label={`Delete alert for ${rule.location_name}`}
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
