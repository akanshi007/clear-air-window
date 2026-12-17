import { GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import type { UserPreferences } from '../types/domain.js';
import { getDynamoDocClient } from '../utils/awsClients.js';

export interface PreferencesStore {
  readonly mode: 'dynamodb' | 'memory';
  get(userId: string): Promise<UserPreferences | null>;
  put(prefs: UserPreferences): Promise<UserPreferences>;
}

class InMemoryPreferencesStore implements PreferencesStore {
  readonly mode = 'memory' as const;
  private readonly store = new Map<string, UserPreferences>();

  async get(userId: string): Promise<UserPreferences | null> {
    return this.store.get(userId) ?? null;
  }

  async put(prefs: UserPreferences): Promise<UserPreferences> {
    this.store.set(prefs.user_id, prefs);
    return prefs;
  }
}

class DynamoDbPreferencesStore implements PreferencesStore {
  readonly mode = 'dynamodb' as const;
  private readonly tableName: string;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  async get(userId: string): Promise<UserPreferences | null> {
    try {
      const res = await getDynamoDocClient().send(
        new GetCommand({
          TableName: this.tableName,
          Key: { user_id: userId },
        })
      );
      return (res.Item as UserPreferences | undefined) ?? null;
    } catch (err) {
      console.warn(
        JSON.stringify({
          level: 'warn',
          msg: 'DynamoDB UserPreferences get failed',
          error: err instanceof Error ? err.message : String(err),
        })
      );
      return null;
    }
  }

  async put(prefs: UserPreferences): Promise<UserPreferences> {
    await getDynamoDocClient().send(
      new PutCommand({
        TableName: this.tableName,
        Item: prefs,
      })
    );
    return prefs;
  }
}

let cachedInstance: PreferencesStore | null = null;

export function getPreferencesStore(): PreferencesStore {
  if (cachedInstance) return cachedInstance;
  const tableName = process.env.PREFERENCES_TABLE_NAME?.trim();
  cachedInstance = tableName ? new DynamoDbPreferencesStore(tableName) : new InMemoryPreferencesStore();
  return cachedInstance;
}
