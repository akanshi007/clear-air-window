import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { getCacheStore } from '../../shared/cache/cacheStore.js';
import { okResponse } from '../../shared/utils/response.js';

export async function handler(_event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  const cacheStore = getCacheStore();
  const timestamp = new Date().toISOString();

  return okResponse(
    {
      status: 'ok',
      cache_mode: cacheStore.mode,
      timestamp,
    },
    {
      source: 'Clear Air Window AWS Backend',
      data_type: 'model_forecast',
      fetched_at: timestamp,
      cache_hit: false,
      stale: false,
    }
  );
}
