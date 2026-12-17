import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import type { AirQualityBundle } from '../types/domain.js';

export interface CachedBundleLookup {
  bundle: AirQualityBundle;
  fresh: boolean;
}

export interface CacheStore {
  readonly mode: 'dynamodb' | 'memory';
  getLatest(locationKey: string): Promise<CachedBundleLookup | null>;
  put(bundle: AirQualityBundle): Promise<void>;
}

class InMemoryCacheStore implements CacheStore {
  readonly mode = 'memory' as const;
  private readonly store = new Map<string, AirQualityBundle>();

  async getLatest(locationKey: string): Promise<CachedBundleLookup | null> {
    const bundle = this.store.get(locationKey);
    if (!bundle) return null;
    const nowEpoch = Math.floor(Date.now() / 1000);
    return {
      bundle,
      fresh: bundle.expires_at > nowEpoch,
    };
  }

  async put(bundle: AirQualityBundle): Promise<void> {
    this.store.set(bundle.location_key, bundle);
  }
}

class DynamoDbCacheStore implements CacheStore {
  readonly mode = 'dynamodb' as const;
  private readonly docClient: DynamoDBDocumentClient;
  private readonly tableName: string;

  constructor(tableName: string, region?: string) {
    this.tableName = tableName;
    const client = new DynamoDBClient({ region: region || process.env.AWS_REGION || 'ap-south-1' });
    this.docClient = DynamoDBDocumentClient.from(client, {
      marshallOptions: { removeUndefinedValues: true },
    });
  }

  async getLatest(locationKey: string): Promise<CachedBundleLookup | null> {
    try {
      const res = await this.docClient.send(
        new QueryCommand({
          TableName: this.tableName,
          KeyConditionExpression: 'location_key = :lk AND begins_with(#ts, :prefix)',
          ExpressionAttributeNames: { '#ts': 'timestamp' },
          ExpressionAttributeValues: {
            ':lk': locationKey,
            ':prefix': 'BUNDLE#',
          },
          ScanIndexForward: false,
          Limit: 1,
        })
      );

      const item = res.Items?.[0] as (AirQualityBundle & { timestamp?: string }) | undefined;
      if (!item) return null;

      const nowEpoch = Math.floor(Date.now() / 1000);
      return {
        bundle: item,
        fresh: item.expires_at > nowEpoch,
      };
    } catch (err) {
      console.warn(
        JSON.stringify({
          level: 'warn',
          msg: 'DynamoDB getLatest failed, continuing without cache',
          error: err instanceof Error ? err.message : String(err),
        })
      );
      return null;
    }
  }

  async put(bundle: AirQualityBundle): Promise<void> {
    const sortKey = `BUNDLE#${bundle.fetched_at.slice(0, 16)}`;
    try {
      await this.docClient.send(
        new PutCommand({
          TableName: this.tableName,
          Item: {
            ...bundle,
            timestamp: sortKey,
            pm25: bundle.current.pm2_5,
            pm10: bundle.current.pm10,
          },
        })
      );
    } catch (err) {
      console.warn(
        JSON.stringify({
          level: 'warn',
          msg: 'DynamoDB put failed, continuing without persisting cache',
          error: err instanceof Error ? err.message : String(err),
        })
      );
    }
  }
}

let cachedInstance: CacheStore | null = null;

export function getCacheStore(): CacheStore {
  if (cachedInstance) return cachedInstance;
  const tableName = process.env.CACHE_TABLE_NAME?.trim();
  if (tableName) {
    cachedInstance = new DynamoDbCacheStore(tableName, process.env.AWS_REGION);
  } else {
    cachedInstance = new InMemoryCacheStore();
  }
  return cachedInstance;
}
