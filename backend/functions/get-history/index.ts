import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { getHistoricalTrends } from '../../shared/services/airQualityService.js';
import { errorResponse, okResponse } from '../../shared/utils/response.js';
import { parseCoordinates, parseHistoryDays } from '../../shared/utils/validation.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const query = event.queryStringParameters ?? {};
    const { lat, lon } = parseCoordinates(query.lat, query.lon);
    const days = parseHistoryDays(query.days, 7);
    const locationName = query.name?.trim() || `Location (${lat.toFixed(2)}, ${lon.toFixed(2)})`;

    const history = await getHistoricalTrends(lat, lon, locationName, days);

    return okResponse(history, {
      source: 'Open-Meteo Air Quality Archive / Historical Model',
      data_type: 'historical_model_estimate',
      aqi_methodology: 'US EPA AQI (Open-Meteo Model)',
      fetched_at: new Date().toISOString(),
      cache_hit: false,
      stale: false,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
