import { ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import type { StatisticalTrendInsight } from '../engine/trendAnalysis.js';
import type {
  AirQualityBundle,
  AssistantResponse,
  RecommendationResult,
} from '../types/domain.js';
import { getBedrockClient } from '../utils/awsClients.js';

export interface AssistantContext {
  question: string;
  locationName: string;
  bundle: AirQualityBundle;
  recommendations: RecommendationResult;
  trendInsight: StatisticalTrendInsight;
}

const ASSISTANT_DISCLAIMER =
  'Grounded strictly on live Open-Meteo model readings and forecast recommendations; not medical advice.';

function buildGroundedFacts(ctx: AssistantContext): string[] {
  const { bundle, recommendations, trendInsight, locationName } = ctx;
  const facts: string[] = [];

  if (bundle.current.pm2_5 !== null) {
    facts.push(
      `${locationName} current PM2.5 is ${bundle.current.pm2_5.toFixed(1)} µg/m³ (US AQI: ${bundle.current.us_aqi ?? 'N/A'} · ${bundle.current.us_aqi_category.label}).`
    );
  }
  if (bundle.weather.wind_speed_10m !== null) {
    facts.push(
      `Current wind speed is ${bundle.weather.wind_speed_10m.toFixed(1)} km/h, temperature ${bundle.weather.temperature_2m?.toFixed(1) ?? 'N/A'} °C, humidity ${bundle.weather.relative_humidity_2m ?? 'N/A'}%.`
    );
  }
  const top = recommendations.recommendations[0];
  if (top) {
    facts.push(
      `Top ${recommendations.duration_hours}h window: ${top.start.slice(11, 16)}–${top.end.slice(11, 16)} with avg PM2.5 ${top.average_pm25.toFixed(1)} µg/m³ (${top.percent_better_than_avg}% lower than 24h avg).`
    );
  }
  facts.push(`24h trend: ${trendInsight.summary}`);
  return facts;
}

function answerWithGroundedEngine(ctx: AssistantContext, facts: string[]): string {
  const q = ctx.question.toLowerCase();
  const { bundle, recommendations, trendInsight, locationName } = ctx;
  const top = recommendations.recommendations[0];
  const alt = recommendations.recommendations[1];

  if (/best|when|window|walk|run|cycl|jog|outdoor|clean/.test(q)) {
    if (!top) {
      return `There are not enough complete upcoming forecast hours for ${locationName} to rank a ${recommendations.duration_hours}-hour window right now.`;
    }
    const altNote = alt
      ? ` Alternative #2 is ${alt.start.slice(11, 16)}–${alt.end.slice(11, 16)} (${alt.average_pm25.toFixed(1)} µg/m³).`
      : '';
    return `For ${locationName} (${recommendations.duration_hours}h duration), the comparatively cleanest upcoming slot is ${top.start.slice(11, 16)}–${top.end.slice(11, 16)} with predicted average PM2.5 of ${top.average_pm25.toFixed(1)} µg/m³ (${top.percent_better_than_avg > 0 ? `${top.percent_better_than_avg}% lower than the 24h average of ${recommendations.baseline_24h_avg_pm25} µg/m³` : 'lowest available window'}).${altNote}`;
  }

  if (/why|high|pollut|bad|spike|wind|weather/.test(q)) {
    const pm25 = bundle.current.pm2_5;
    const wind = bundle.weather.wind_speed_10m;
    const windNote =
      wind !== null && wind < 8
        ? `Wind speed is low (${wind.toFixed(1)} km/h), which limits vertical and horizontal dispersion of particulate matter.`
        : wind !== null
          ? `Wind speed is ${wind.toFixed(1)} km/h.`
          : 'Wind speed is currently unavailable.';
    const spikeNote =
      trendInsight.peak_hour && trendInsight.peak_pm25 !== null
        ? ` Forecast PM2.5 peaks around ${trendInsight.peak_hour.slice(11, 16)} at ${trendInsight.peak_pm25.toFixed(1)} µg/m³ and dips lowest near ${trendInsight.lowest_hour?.slice(11, 16)} (${trendInsight.lowest_pm25?.toFixed(1)} µg/m³).`
        : '';
    return `${locationName} currently records PM2.5 at ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'N/A'} and US AQI ${bundle.current.us_aqi ?? 'N/A'} (${bundle.current.us_aqi_category.label}). ${windNote}${spikeNote}`;
  }

  if (/trend|chang|forecast|24|hour|rise|fall/.test(q)) {
    return `${trendInsight.summary} Peak predicted PM2.5 is ${trendInsight.peak_pm25 ?? 'N/A'} µg/m³ around ${trendInsight.peak_hour?.slice(11, 16) ?? 'N/A'}, and lowest is ${trendInsight.lowest_pm25 ?? 'N/A'} µg/m³ around ${trendInsight.lowest_hour?.slice(11, 16) ?? 'N/A'}.`;
  }

  return [
    `Live summary for ${locationName}:`,
    facts.join(' '),
  ].join(' ');
}

export async function askPollutionAssistant(ctx: AssistantContext): Promise<AssistantResponse> {
  const facts = buildGroundedFacts(ctx);
  const modelId = process.env.BEDROCK_MODEL_ID?.trim();

  if (modelId) {
    try {
      const compactContext = {
        location: ctx.locationName,
        current: ctx.bundle.current,
        weather: ctx.bundle.weather,
        trend_analysis: ctx.trendInsight,
        recommendations: ctx.recommendations.recommendations.slice(0, 3),
        baseline_24h_avg_pm25: ctx.recommendations.baseline_24h_avg_pm25,
      };

      const systemPrompt = [
        'You are the Clear Air Window AI Pollution Assistant.',
        'Answer strictly using ONLY the JSON air-quality context provided.',
        'Never invent pollutant concentrations, station names, or timestamps.',
        'Never provide medical diagnoses or guarantee outdoor air is medically safe; frame recommendations as comparatively cleaner forecast periods.',
        'Keep responses concise (3-5 sentences max).',
      ].join(' ');

      const userPrompt = `Context JSON:\n${JSON.stringify(compactContext)}\n\nUser Question: ${ctx.question}`;

      const res = await getBedrockClient().send(
        new ConverseCommand({
          modelId,
          system: [{ text: systemPrompt }],
          messages: [{ role: 'user', content: [{ text: userPrompt }] }],
          inferenceConfig: { maxTokens: 350, temperature: 0.2 },
        })
      );

      const text = res.output?.message?.content
        ?.map((block) => block.text || '')
        .join('')
        .trim();

      if (text) {
        return {
          answer: text,
          provider: 'amazon-bedrock',
          model_id: modelId,
          grounded_facts: facts,
          disclaimer: ASSISTANT_DISCLAIMER,
        };
      }
    } catch (err) {
      console.warn(
        JSON.stringify({
          level: 'warn',
          msg: 'Amazon Bedrock invocation unavailable; using deterministic grounded engine',
          error: err instanceof Error ? err.message : String(err),
        })
      );
    }
  }

  return {
    answer: answerWithGroundedEngine(ctx, facts),
    provider: 'grounded-local-engine',
    model_id: modelId ? `${modelId} (fallback)` : 'deterministic-grounded-v1',
    grounded_facts: facts,
    disclaimer: ASSISTANT_DISCLAIMER,
  };
}
