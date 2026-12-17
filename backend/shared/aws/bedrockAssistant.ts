import { ConverseCommand, type Message } from '@aws-sdk/client-bedrock-runtime';
import type { StatisticalTrendInsight } from '../engine/trendAnalysis.js';
import type {
  AirQualityBundle,
  AssistantResponse,
  RecommendationResult,
} from '../types/domain.js';
import { getBedrockClient } from '../utils/awsClients.js';

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface AssistantContext {
  question: string;
  locationName: string;
  bundle: AirQualityBundle;
  recommendations: RecommendationResult;
  trendInsight: StatisticalTrendInsight;
  history?: ChatTurn[];
}

const ASSISTANT_DISCLAIMER =
  'Based on live Open-Meteo model forecasts — a helpful guide, not medical advice.';

function formatClock12(isoLocal: string | null | undefined): string {
  if (!isoLocal) return 'N/A';
  const timePart = isoLocal.split('T')[1] || '00:00';
  const [hRaw, mRaw = '00'] = timePart.split(':');
  const h = Number(hRaw);
  if (!Number.isFinite(h)) return isoLocal;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mRaw} ${suffix}`;
}

function buildGroundedFacts(ctx: AssistantContext): string[] {
  const { bundle, recommendations, trendInsight, locationName } = ctx;
  const facts: string[] = [];

  if (bundle.current.pm2_5 !== null) {
    facts.push(
      `${locationName}: PM2.5 is ${bundle.current.pm2_5.toFixed(1)} µg/m³, US AQI is ${bundle.current.us_aqi ?? 'N/A'} (${bundle.current.us_aqi_category.label}).`
    );
  }
  if (bundle.weather.wind_speed_10m !== null) {
    facts.push(
      `Weather: ${bundle.weather.temperature_2m?.toFixed(1) ?? 'N/A'}°C, wind ${bundle.weather.wind_speed_10m.toFixed(1)} km/h, humidity ${bundle.weather.relative_humidity_2m ?? 'N/A'}%.`
    );
  }
  const top = recommendations.recommendations[0];
  if (top) {
    facts.push(
      `Best ${recommendations.duration_hours}h window: ${formatClock12(top.start)} to ${formatClock12(top.end)} (avg PM2.5 ${top.average_pm25.toFixed(1)} µg/m³).`
    );
  }
  if (trendInsight.lowest_hour && trendInsight.peak_hour) {
    facts.push(
      `24h range: lowest near ${formatClock12(trendInsight.lowest_hour)} (${trendInsight.lowest_pm25?.toFixed(1)} µg/m³), peak near ${formatClock12(trendInsight.peak_hour)} (${trendInsight.peak_pm25?.toFixed(1)} µg/m³).`
    );
  }
  return facts;
}

function answerWithGroundedEngine(ctx: AssistantContext): string {
  const q = ctx.question.toLowerCase().trim();
  const { bundle, recommendations, trendInsight, locationName } = ctx;
  const top = recommendations.recommendations[0];
  const alt = recommendations.recommendations[1];
  const pm25 = bundle.current.pm2_5;
  const aqi = bundle.current.us_aqi;
  const category = bundle.current.us_aqi_category.label;
  const wind = bundle.weather.wind_speed_10m;

  if (/^(hi|hello|hey|namaste|good morning|good evening|help)\b/.test(q)) {
    return `Hello! I can help you plan outdoor time in ${locationName}. Right now, the air quality is ${category}${aqi !== null ? ` with a US AQI of ${Math.round(aqi)}` : ''}${top ? `, and the cleanest ${recommendations.duration_hours}-hour window today is ${formatClock12(top.start)} to ${formatClock12(top.end)}` : ''}. Ask me when to go out, why pollution is changing, or about today's forecast.`;
  }

  if (/what is pm2\.?5|what is pm10|what is aqi|mean|explain/.test(q)) {
    return `PM2.5 refers to tiny airborne particles under 2.5 micrometers that can enter your lungs, while US AQI is a 0 to 500 scale summarizing overall air quality. Right now in ${locationName}, PM2.5 is ${pm25 !== null ? `${pm25.toFixed(1)} micrograms per cubic meter` : 'unavailable'} and US AQI is ${aqi !== null ? Math.round(aqi) : 'unavailable'} (${category}).`;
  }

  if (/best|when|window|walk|run|jog|cycl|exercis|out|clean|now/.test(q)) {
    if (!top) {
      return `Right now in ${locationName}, PM2.5 is ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'unavailable'}, and there are not enough complete forecast hours to pick a ${recommendations.duration_hours}-hour window.`;
    }
    const compare =
      top.percent_better_than_avg > 0 && recommendations.baseline_24h_avg_pm25
        ? `, which is ${top.percent_better_than_avg}% cleaner than the 24-hour average of ${recommendations.baseline_24h_avg_pm25} µg/m³`
        : '';
    const altNote = alt
      ? ` Another good option is ${formatClock12(alt.start)} to ${formatClock12(alt.end)} at ${alt.average_pm25.toFixed(1)} µg/m³.`
      : '';
    return `For a ${recommendations.duration_hours}-hour outing in ${locationName}, the cleanest forecast window is ${formatClock12(top.start)} to ${formatClock12(top.end)} with an average PM2.5 of ${top.average_pm25.toFixed(1)} µg/m³${compare}.${altNote}`;
  }

  if (/mask|safe|health|breath|asthma|children|elder/.test(q)) {
    const windowTip = top
      ? ` If you need to go outside, ${formatClock12(top.start)} to ${formatClock12(top.end)} is predicted to have the lowest PM2.5 (${top.average_pm25.toFixed(1)} µg/m³).`
      : '';
    return `In ${locationName}, the current US AQI is ${aqi !== null ? Math.round(aqi) : 'unavailable'} (${category}) with PM2.5 at ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'unavailable'}. ${bundle.current.us_aqi_category.guidance}${windowTip} Remember this is forecast guidance, not medical advice.`;
  }

  if (/why|high|pollut|bad|spike|wind|weather|rain|humid/.test(q)) {
    const windNote =
      wind !== null && wind < 8
        ? `Wind speed is low at ${wind.toFixed(1)} km/h, so pollutants disperse more slowly.`
        : wind !== null
          ? `Wind speed is ${wind.toFixed(1)} km/h, which helps move air around.`
          : 'Wind speed data is currently unavailable.';
    const peakNote =
      trendInsight.peak_hour && trendInsight.peak_pm25 !== null
        ? ` Pollution is expected to peak around ${formatClock12(trendInsight.peak_hour)} (${trendInsight.peak_pm25.toFixed(1)} µg/m³) and dip lowest around ${formatClock12(trendInsight.lowest_hour)} (${trendInsight.lowest_pm25?.toFixed(1)} µg/m³).`
        : '';
    return `${locationName} currently has PM2.5 at ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'unavailable'} (${category}). ${windNote}${peakNote}`;
  }

  if (/trend|chang|forecast|later|tonight|morning|evening|24|hour|better|worse/.test(q)) {
    const dir =
      trendInsight.direction === 'Falling'
        ? 'Air quality is expected to improve over the next 24 hours.'
        : trendInsight.direction === 'Rising'
          ? 'Pollution is expected to increase later in the next 24 hours.'
          : 'Pollution levels are forecast to stay fairly steady over the next 24 hours.';
    return `${dir} In ${locationName}, the cleanest hour is around ${formatClock12(trendInsight.lowest_hour)} (${trendInsight.lowest_pm25 ?? 'N/A'} µg/m³) and the highest is around ${formatClock12(trendInsight.peak_hour)} (${trendInsight.peak_pm25 ?? 'N/A'} µg/m³).`;
  }

  return `In ${locationName}, air quality is currently ${category} (US AQI ${aqi !== null ? Math.round(aqi) : 'N/A'}, PM2.5 ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'N/A'}).${top ? ` The best ${recommendations.duration_hours}-hour window to go outside is ${formatClock12(top.start)} to ${formatClock12(top.end)} (${top.average_pm25.toFixed(1)} µg/m³).` : ''}`;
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
        'You are a friendly, clear outdoor air quality assistant for everyday users.',
        'Answer using ONLY the provided live JSON data.',
        'Use plain spoken English sentences without markdown asterisks or bullet lists so answers read and speak naturally.',
        'Use 12-hour clock times (like 6:00 AM to 8:00 AM).',
        'Never invent readings or give medical diagnoses.',
        'Keep answers concise (2 to 4 short sentences).',
      ].join(' ');

      const messages: Message[] = [];
      for (const turn of (ctx.history ?? []).slice(-6)) {
        if (turn.text.trim()) {
          messages.push({
            role: turn.role,
            content: [{ text: turn.text.trim() }],
          });
        }
      }
      messages.push({
        role: 'user',
        content: [
          {
            text: `Live Data JSON:\n${JSON.stringify(compactContext)}\n\nUser Question: ${ctx.question}`,
          },
        ],
      });

      const res = await getBedrockClient().send(
        new ConverseCommand({
          modelId,
          system: [{ text: systemPrompt }],
          messages,
          inferenceConfig: { maxTokens: 320, temperature: 0.2 },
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
    answer: answerWithGroundedEngine(ctx),
    provider: 'grounded-local-engine',
    model_id: modelId ? `${modelId} (fallback)` : 'clear-air-assistant-v2',
    grounded_facts: facts,
    disclaimer: ASSISTANT_DISCLAIMER,
  };
}
