import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { analyzeHourlyTrends } from '../../shared/engine/trendAnalysis.js';
import {
  computeForecastTrend,
  extractUpcomingHourly,
  getAirQualityBundle,
} from '../../shared/services/airQualityService.js';
import { errorResponse, okResponse } from '../../shared/utils/response.js';
import { parseCoordinates, parseForecastHours } from '../../shared/utils/validation.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const query = event.queryStringParameters ?? {};
    const { lat, lon } = parseCoordinates(query.lat, query.lon);
    const hours = parseForecastHours(query.hours, 24);
    const locationName = query.name?.trim() || `Location (${lat.toFixed(2)}, ${lon.toFixed(2)})`;

    const { bundle, meta } = await getAirQualityBundle(lat, lon);
    const upcoming = extractUpcomingHourly(bundle, hours);
    const trend = computeForecastTrend(upcoming);
    const trend_analysis = analyzeHourlyTrends(upcoming);

    return okResponse(
      {
        location: {
          name: locationName,
          lat: bundle.latitude,
          lon: bundle.longitude,
          timezone: bundle.timezone,
        },
        hours: upcoming.length,
        trend,
        trend_analysis,
        hourly: upcoming,
      },
      meta
    );
  } catch (err) {
    return errorResponse(err);
  }
}
