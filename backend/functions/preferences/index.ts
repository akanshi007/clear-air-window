import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { getPreferencesStore } from '../../shared/store/preferencesStore.js';
import type {
  ActivityType,
  LocationPoint,
  SavedLocation,
  UserPreferences,
  UserProfile,
} from '../../shared/types/domain.js';
import { errorResponse, okResponse } from '../../shared/utils/response.js';
import { parseDurationHours, parseUserId, ValidationError } from '../../shared/utils/validation.js';

const DEFAULT_PREFERENCES = (userId: string): UserPreferences => ({
  user_id: userId,
  preferred_location: {
    name: 'Kolkata',
    admin1: 'West Bengal',
    country: 'India',
    lat: 22.5726,
    lon: 88.3639,
  },
  activity_type: 'Cycle',
  activity_duration: 2,
  pm25_threshold: 60,
  saved_locations: [
    {
      id: '22.57_88.36',
      name: 'Kolkata',
      admin1: 'West Bengal',
      country: 'India',
      lat: 22.5726,
      lon: 88.3639,
      tag: 'Home',
    },
  ],
  updated_at: new Date().toISOString(),
});

const VALID_ACTIVITIES = new Set<ActivityType>(['Walk', 'Run', 'Cycle', 'Outdoor']);
const VALID_TAGS = new Set<SavedLocation['tag']>(['Home', 'College', 'Office', 'Favourite']);

function sanitizeLocation(raw: unknown): LocationPoint | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const lat = Number(obj.lat);
  const lon = Number(obj.lon);
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (!name || !Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    return null;
  }
  return {
    name,
    country: typeof obj.country === 'string' ? obj.country : 'India',
    admin1: typeof obj.admin1 === 'string' ? obj.admin1 : undefined,
    lat,
    lon,
    timezone: typeof obj.timezone === 'string' ? obj.timezone : undefined,
  };
}

function sanitizeProfile(raw: unknown): UserProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const firstName = typeof obj.first_name === 'string' ? obj.first_name.trim() : '';
  const lastName = typeof obj.last_name === 'string' ? obj.last_name.trim() : '';
  const email = typeof obj.email === 'string' ? obj.email.trim() : '';
  const mobile = typeof obj.mobile === 'string' ? obj.mobile.trim() : '';
  const authProvider = obj.auth_provider === 'google' ? 'google' : 'form';
  if (!firstName || !email) return null;
  return {
    first_name: firstName.slice(0, 60),
    last_name: lastName.slice(0, 60),
    email: email.slice(0, 120),
    mobile: mobile ? mobile.slice(0, 24) : undefined,
    auth_provider: authProvider,
  };
}

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const store = getPreferencesStore();
    const method = (event.httpMethod || (event as unknown as { requestContext?: { http?: { method?: string } } }).requestContext?.http?.method || 'GET').toUpperCase();
    const query = event.queryStringParameters ?? {};

    if (method === 'GET') {
      const userId = parseUserId(query.user_id);
      const existing = await store.get(userId);
      const preferences = existing ?? DEFAULT_PREFERENCES(userId);

      return okResponse(
        { preferences, storage_mode: store.mode },
        {
          source: store.mode === 'dynamodb' ? 'Amazon DynamoDB (UserPreferences)' : 'In-Memory Preferences Store',
          data_type: 'system',
          fetched_at: new Date().toISOString(),
          cache_hit: Boolean(existing),
          stale: false,
        }
      );
    }

    if (method === 'POST') {
      let body: Record<string, unknown>;
      try {
        body = event.body ? (JSON.parse(event.body) as Record<string, unknown>) : {};
      } catch {
        throw new ValidationError('INVALID_JSON', 'Request body must be valid JSON.');
      }

      const userId = parseUserId(typeof body.user_id === 'string' ? body.user_id : query.user_id);
      const existing = (await store.get(userId)) ?? DEFAULT_PREFERENCES(userId);

      const activityType =
        typeof body.activity_type === 'string' && VALID_ACTIVITIES.has(body.activity_type as ActivityType)
          ? (body.activity_type as ActivityType)
          : existing.activity_type;

      const activityDuration =
        body.activity_duration !== undefined
          ? parseDurationHours(String(body.activity_duration), existing.activity_duration)
          : existing.activity_duration;

      const thresholdRaw = body.pm25_threshold !== undefined ? Number(body.pm25_threshold) : existing.pm25_threshold;
      if (!Number.isFinite(thresholdRaw) || thresholdRaw < 5 || thresholdRaw > 500) {
        throw new ValidationError('INVALID_THRESHOLD', 'pm25_threshold must be between 5 and 500 µg/m³.');
      }

      let savedLocations = existing.saved_locations;
      if (Array.isArray(body.saved_locations)) {
        savedLocations = body.saved_locations
          .map((item): SavedLocation | null => {
            const loc = sanitizeLocation(item);
            if (!loc) return null;
            const rawTag = (item as Record<string, unknown>).tag;
            const tag =
              typeof rawTag === 'string' && VALID_TAGS.has(rawTag as SavedLocation['tag'])
                ? (rawTag as SavedLocation['tag'])
                : 'Favourite';
            return {
              ...loc,
              id: `${loc.lat.toFixed(2)}_${loc.lon.toFixed(2)}`,
              tag,
            };
          })
          .filter((x): x is SavedLocation => x !== null)
          .slice(0, 10);
      }

      const preferredLocation =
        body.preferred_location !== undefined
          ? sanitizeLocation(body.preferred_location)
          : existing.preferred_location;

      const profile =
        body.profile !== undefined
          ? sanitizeProfile(body.profile)
          : existing.profile ?? null;

      const updated: UserPreferences = {
        user_id: userId,
        profile,
        preferred_location: preferredLocation,
        activity_type: activityType,
        activity_duration: activityDuration,
        pm25_threshold: Math.round(thresholdRaw),
        saved_locations: savedLocations,
        updated_at: new Date().toISOString(),
      };

      await store.put(updated);

      return okResponse(
        { preferences: updated, storage_mode: store.mode },
        {
          source: store.mode === 'dynamodb' ? 'Amazon DynamoDB (UserPreferences)' : 'In-Memory Preferences Store',
          data_type: 'system',
          fetched_at: updated.updated_at,
          cache_hit: false,
          stale: false,
        }
      );
    }

    throw new ValidationError('METHOD_NOT_ALLOWED', `Unsupported method ${method}`, 405);
  } catch (err) {
    return errorResponse(err);
  }
}
