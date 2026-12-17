import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { generateRecommendations } from '../../shared/engine/recommendationEngine.js';
import { getAirQualityBundle } from '../../shared/services/airQualityService.js';
import { errorResponse, okResponse } from '../../shared/utils/response.js';
import { parseCoordinates, parseDurationHours } from '../../shared/utils/validation.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const query = event.queryStringParameters ?? {};
    const { lat, lon } = parseCoordinates(query.lat, query.lon);
    const duration = parseDurationHours(query.duration, 2);
    const locationName = query.name?.trim() || `Location (${lat.toFixed(2)}, ${lon.toFixed(2)})`;

    const { bundle, meta } = await getAirQualityBundle(lat, lon);
    const result = generateRecommendations({
      locationName,
      durationHours: duration,
      hourly: bundle.hourly,
      utcOffsetSeconds: bundle.utc_offset_seconds,
    });

    return okResponse(result, meta);
  } catch (err) {
    return errorResponse(err);
  }
}
