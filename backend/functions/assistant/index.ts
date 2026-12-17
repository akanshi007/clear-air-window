import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import {
  askPollutionAssistant,
  type AssistantLanguage,
  type ChatTurn,
} from '../../shared/aws/bedrockAssistant.js';
import { recordMetric } from '../../shared/aws/cloudwatchMetrics.js';
import { generateRecommendations } from '../../shared/engine/recommendationEngine.js';
import { analyzeHourlyTrends } from '../../shared/engine/trendAnalysis.js';
import { extractUpcomingHourly, getAirQualityBundle } from '../../shared/services/airQualityService.js';
import { errorResponse, okResponse } from '../../shared/utils/response.js';
import { parseCoordinates, parseDurationHours, ValidationError } from '../../shared/utils/validation.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    let body: Record<string, unknown>;
    try {
      body = event.body ? (JSON.parse(event.body) as Record<string, unknown>) : {};
    } catch {
      throw new ValidationError('INVALID_JSON', 'Request body must be valid JSON.');
    }

    const question = typeof body.question === 'string' ? body.question.trim() : '';
    if (question.length < 3 || question.length > 400) {
      throw new ValidationError(
        'INVALID_QUESTION',
        'Provide a "question" between 3 and 400 characters.'
      );
    }

    const { lat, lon } = parseCoordinates(
      body.lat !== undefined ? String(body.lat) : undefined,
      body.lon !== undefined ? String(body.lon) : undefined
    );
    const duration = parseDurationHours(
      body.duration !== undefined ? String(body.duration) : undefined,
      2
    );
    const locationName =
      typeof body.name === 'string' && body.name.trim()
        ? body.name.trim()
        : `Location (${lat.toFixed(2)}, ${lon.toFixed(2)})`;

    const { bundle } = await getAirQualityBundle(lat, lon);
    const upcoming = extractUpcomingHourly(bundle, 24);
    const trendInsight = analyzeHourlyTrends(upcoming);
    const recommendations = generateRecommendations({
      locationName,
      durationHours: duration,
      hourly: bundle.hourly,
      utcOffsetSeconds: bundle.utc_offset_seconds,
    });

    await recordMetric('AssistantQueries');

    const history: ChatTurn[] = Array.isArray(body.history)
      ? body.history
          .filter(
            (item): item is ChatTurn =>
              Boolean(item) &&
              typeof item === 'object' &&
              (item.role === 'user' || item.role === 'assistant') &&
              typeof item.text === 'string'
          )
          .slice(-6)
      : [];

    const language: AssistantLanguage =
      body.language === 'hi' || body.language === 'en' || body.language === 'auto'
        ? body.language
        : 'auto';

    const userName =
      typeof body.user_name === 'string' && body.user_name.trim()
        ? body.user_name.trim().slice(0, 40)
        : undefined;

    const answer = await askPollutionAssistant({
      question,
      locationName,
      bundle,
      recommendations,
      trendInsight,
      history,
      language,
      userName,
    });

    return okResponse(answer, {
      source:
        answer.provider === 'amazon-bedrock'
          ? `Amazon Bedrock (${answer.model_id})`
          : 'Grounded Air-Quality Engine (Bedrock-Ready)',
      data_type: 'model_forecast',
      aqi_methodology: 'US EPA AQI (Open-Meteo Model)',
      fetched_at: new Date().toISOString(),
      cache_hit: false,
      stale: false,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
