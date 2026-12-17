import { useEffect, useState } from 'react';
import { Cloud } from 'lucide-react';
import { fetchHealthStatus } from '../services/apiClient';
import type { HealthStatusData } from '../types/api';

export function AwsStatusBar() {
  const [health, setHealth] = useState<HealthStatusData | null>(null);

  useEffect(() => {
    void fetchHealthStatus().then(setHealth);
  }, []);

  if (!health) return null;

  const items = [
    { label: 'Lambda/API', value: health.status === 'ok' ? 'Active' : 'GitHub Pages Static' },
    { label: 'DynamoDB Cache', value: health.aws_integrations.dynamodb_cache },
    { label: 'DynamoDB Prefs/Alerts', value: health.aws_integrations.dynamodb_alerts },
    { label: 'Amazon SNS', value: health.aws_integrations.sns_alerts },
    { label: 'Amazon Bedrock', value: health.aws_integrations.bedrock_assistant },
    { label: 'EventBridge', value: health.aws_integrations.eventbridge_schedule },
    { label: 'CloudWatch', value: health.aws_integrations.cloudwatch_metrics },
  ];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-2 px-4 pb-3 text-[11px] text-[var(--text-muted)] sm:px-6 lg:px-8">
      <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-secondary)]">
        <Cloud className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
        AWS Integrations:
      </span>
      {items.map((item) => (
        <span
          key={item.label}
          className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5"
        >
          {item.label}: <strong className="font-medium text-[var(--text-primary)]">{item.value}</strong>
        </span>
      ))}
    </div>
  );
}
