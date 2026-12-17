import { DeleteCommand, PutCommand, QueryCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import type { AlertRule } from '../types/domain.js';
import { getDynamoDocClient } from '../utils/awsClients.js';

export interface AlertsStore {
  readonly mode: 'dynamodb' | 'memory';
  listByUser(userId: string): Promise<AlertRule[]>;
  listAllEnabled(): Promise<AlertRule[]>;
  put(alert: AlertRule): Promise<AlertRule>;
  delete(userId: string, alertId: string): Promise<boolean>;
}

class InMemoryAlertsStore implements AlertsStore {
  readonly mode = 'memory' as const;
  private readonly store = new Map<string, AlertRule>();

  private key(userId: string, alertId: string): string {
    return `${userId}::${alertId}`;
  }

  async listByUser(userId: string): Promise<AlertRule[]> {
    return Array.from(this.store.values())
      .filter((a) => a.user_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async listAllEnabled(): Promise<AlertRule[]> {
    return Array.from(this.store.values()).filter((a) => a.enabled);
  }

  async put(alert: AlertRule): Promise<AlertRule> {
    this.store.set(this.key(alert.user_id, alert.alert_id), alert);
    return alert;
  }

  async delete(userId: string, alertId: string): Promise<boolean> {
    return this.store.delete(this.key(userId, alertId));
  }
}

class DynamoDbAlertsStore implements AlertsStore {
  readonly mode = 'dynamodb' as const;
  private readonly tableName: string;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  async listByUser(userId: string): Promise<AlertRule[]> {
    const res = await getDynamoDocClient().send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'user_id = :uid',
        ExpressionAttributeValues: { ':uid': userId },
      })
    );
    return ((res.Items as AlertRule[] | undefined) ?? []).sort((a, b) =>
      b.created_at.localeCompare(a.created_at)
    );
  }

  async listAllEnabled(): Promise<AlertRule[]> {
    const res = await getDynamoDocClient().send(
      new ScanCommand({
        TableName: this.tableName,
        FilterExpression: 'enabled = :en',
        ExpressionAttributeValues: { ':en': true },
      })
    );
    return (res.Items as AlertRule[] | undefined) ?? [];
  }

  async put(alert: AlertRule): Promise<AlertRule> {
    await getDynamoDocClient().send(
      new PutCommand({
        TableName: this.tableName,
        Item: alert,
      })
    );
    return alert;
  }

  async delete(userId: string, alertId: string): Promise<boolean> {
    const res = await getDynamoDocClient().send(
      new DeleteCommand({
        TableName: this.tableName,
        Key: { user_id: userId, alert_id: alertId },
        ReturnValues: 'ALL_OLD',
      })
    );
    return Boolean(res.Attributes);
  }
}

let cachedInstance: AlertsStore | null = null;

export function getAlertsStore(): AlertsStore {
  if (cachedInstance) return cachedInstance;
  const tableName = process.env.ALERTS_TABLE_NAME?.trim();
  cachedInstance = tableName ? new DynamoDbAlertsStore(tableName) : new InMemoryAlertsStore();
  return cachedInstance;
}
