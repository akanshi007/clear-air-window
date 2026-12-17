import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { INDIA_STATES_AND_PLACES } from '../../shared/data/indiaLocations.js';
import { reverseGeocode, searchLocations } from '../../shared/clients/geocoding.js';
import { errorResponse, okResponse } from '../../shared/utils/response.js';
import { parseCoordinates, ValidationError } from '../../shared/utils/validation.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const query = event.queryStringParameters ?? {};
    const fetchedAt = new Date().toISOString();

    if (query.mode === 'hierarchy') {
      return okResponse(
        {
          countries: [{ code: 'IN', name: 'India' }],
          states: INDIA_STATES_AND_PLACES,
        },
        {
          source: 'India Administrative Directory',
          data_type: 'geocoding',
          fetched_at: fetchedAt,
          cache_hit: true,
          stale: false,
        }
      );
    }

    if (query.lat !== undefined && query.lon !== undefined) {
      const { lat, lon } = parseCoordinates(query.lat, query.lon);
      const location = await reverseGeocode(lat, lon);
      return okResponse(
        { results: [location] },
        {
          source: 'OpenStreetMap Nominatim',
          data_type: 'geocoding',
          fetched_at: fetchedAt,
          cache_hit: false,
          stale: false,
        }
      );
    }

    const q = query.q?.trim() || '';
    if (q.length < 2) {
      throw new ValidationError(
        'INVALID_SEARCH_QUERY',
        'Provide "mode=hierarchy", "q" (at least 2 characters), or both "lat" and "lon".'
      );
    }

    const results = await searchLocations({
      query: q,
      countryCode: query.country || 'ALL',
      stateName: query.state,
    });

    return okResponse(
      { results },
      {
        source: 'Open-Meteo & OSM Geocoding (India + Global)',
        data_type: 'geocoding',
        fetched_at: fetchedAt,
        cache_hit: false,
        stale: false,
      }
    );
  } catch (err) {
    return errorResponse(err);
  }
}
