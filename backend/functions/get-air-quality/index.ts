import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { getAirQualityBundle } from '../../shared/services/airQualityService.js';
import { fetchOptionalCpcbStations } from '../../shared/clients/cpcb.js';
import { errorResponse, okResponse } from '../../shared/utils/response.js';
import { parseCoordinates } from '../../shared/utils/validation.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const query = event.queryStringParameters ?? {};
    const { lat, lon } = parseCoordinates(query.lat, query.lon);
    const locationName = query.name?.trim() || `Location (${lat.toFixed(2)}, ${lon.toFixed(2)})`;
    const includeStations = query.includeStations === 'true';

    const [{ bundle, meta }, cpcbStations] = await Promise.all([
      getAirQualityBundle(lat, lon),
      includeStations ? fetchOptionalCpcbStations(query.city?.trim()) : Promise.resolve([]),
    ]);

    return okResponse(
      {
        location: {
          name: locationName,
          lat: bundle.latitude,
          lon: bundle.longitude,
          timezone: bundle.timezone,
        },
        current: bundle.current,
        weather: bundle.weather,
        cpcb_stations: cpcbStations,
      },
      meta
    );
  } catch (err) {
    return errorResponse(err);
  }
}
