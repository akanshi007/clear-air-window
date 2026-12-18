import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { fetchHealthStatus } from '../services/apiClient';
import type { HealthStatusData } from '../types/api';

export function AwsStatusBar({ darkSurface = false }: { darkSurface?: boolean }) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [health, setHealth] = useState<HealthStatusData | null>(null);

  useEffect(() => {
    void fetchHealthStatus().then(setHealth);
  }, []);

  if (!health) return null;

  const items = [
    { label: 'Backend API', value: health.status === 'ok' ? 'Connected' : 'Static Browser Mode' },
    { label: 'DynamoDB Cache', value: health.aws_integrations.dynamodb_cache },
    { label: 'DynamoDB Preferences', value: health.aws_integrations.dynamodb_preferences },
    { label: 'DynamoDB Alerts', value: health.aws_integrations.dynamodb_alerts },
    { label: 'Amazon SNS Alerts', value: health.aws_integrations.sns_alerts },
    { label: 'Amazon Bedrock AI', value: health.aws_integrations.bedrock_assistant },
    { label: 'EventBridge Schedule', value: health.aws_integrations.eventbridge_schedule },
    { label: 'CloudWatch Metrics', value: health.aws_integrations.cloudwatch_metrics },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className={`text-xs font-medium underline underline-offset-4 ${
          darkSurface
            ? 'text-[#A8E6CF] hover:text-white'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
        }`}
      >
        System &amp; AWS Status
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-[var(--text-primary)] shadow-xl"
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <h1 id={titleId} className="text-base font-semibold">
            System &amp; AWS Integrations
          </h1>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close system status"
            className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul className="mt-4 divide-y divide-[var(--border-subtle)] text-sm">
          {items.map((item) => (
            <li key={item.label} className="flex items-center justify-between py-2">
              <span className="text-[var(--text-secondary)]">{item.label}</span>
              <span className="font-medium text-[var(--text-primary)]">{item.value}</span>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            Close
          </button>
        </div>
      </dialog>
    </>
  );
}
