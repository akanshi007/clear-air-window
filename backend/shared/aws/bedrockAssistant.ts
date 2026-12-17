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

export type AssistantLanguage = 'auto' | 'en' | 'hi';

export interface AssistantContext {
  question: string;
  locationName: string;
  bundle: AirQualityBundle;
  recommendations: RecommendationResult;
  trendInsight: StatisticalTrendInsight;
  history?: ChatTurn[];
  language?: AssistantLanguage;
}

const DISCLAIMER_EN =
  'Based on live Open-Meteo model forecasts — a helpful guide, not medical advice.';
const DISCLAIMER_HI =
  'यह लाइव Open-Meteo मॉडल पूर्वानुमान पर आधारित जानकारी है, चिकित्सीय सलाह नहीं है।';

const HINGLISH_HINT_RE =
  /\b(kya|kab|kaise|kyun|kyu|aaj|kal|bahar|hawa|pradushan|pradooshan|saaf|samay|kaun|kitna|kitni|batao|bataiye|kahan|jaana|jana|chalna|daudna|ghumne|pehen|pehan|mausam|accha|achha|kharab|behtar|shukriya|dhanyawad|namaste|hindi|sair|theek|thik)\b/i;

export function detectResponseLanguage(
  question: string,
  preferred: AssistantLanguage = 'auto'
): 'en' | 'hi' {
  if (preferred === 'hi') return 'hi';
  if (preferred === 'en') return 'en';
  if (/[\u0900-\u097F]/.test(question)) return 'hi';
  if (HINGLISH_HINT_RE.test(question)) return 'hi';
  return 'en';
}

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

function translateCategoryHindi(label: string): string {
  switch (label) {
    case 'Good':
      return 'अच्छी (Good)';
    case 'Moderate':
      return 'मध्यम (Moderate)';
    case 'Unhealthy for Sensitive Groups':
      return 'संवेदनशील लोगों के लिए अस्वास्थ्यकर';
    case 'Unhealthy':
      return 'अस्वास्थ्यकर (Unhealthy)';
    case 'Very Unhealthy':
      return 'बहुत अस्वास्थ्यकर';
    case 'Hazardous':
      return 'खतरनाक (Hazardous)';
    default:
      return 'उपलब्ध नहीं';
  }
}

function buildGroundedFacts(ctx: AssistantContext, lang: 'en' | 'hi'): string[] {
  const { bundle, recommendations, trendInsight, locationName } = ctx;
  const facts: string[] = [];
  const top = recommendations.recommendations[0];

  if (lang === 'hi') {
    if (bundle.current.pm2_5 !== null) {
      facts.push(
        `${locationName}: अभी PM2.5 स्तर ${bundle.current.pm2_5.toFixed(1)} µg/m³ और US AQI ${bundle.current.us_aqi ?? 'उपलब्ध नहीं'} (${translateCategoryHindi(bundle.current.us_aqi_category.label)}) है।`
      );
    }
    if (bundle.weather.wind_speed_10m !== null) {
      facts.push(
        `मौसम: तापमान ${bundle.weather.temperature_2m?.toFixed(1) ?? 'N/A'}°C, हवा की गति ${bundle.weather.wind_speed_10m.toFixed(1)} km/h, नमी ${bundle.weather.relative_humidity_2m ?? 'N/A'}%।`
      );
    }
    if (top) {
      facts.push(
        `सबसे बेहतर ${recommendations.duration_hours} घंटे का समय: ${formatClock12(top.start)} से ${formatClock12(top.end)} (औसत PM2.5 ${top.average_pm25.toFixed(1)} µg/m³)।`
      );
    }
    return facts;
  }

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

function answerHindiGrounded(ctx: AssistantContext): string {
  const q = ctx.question.toLowerCase().trim();
  const { bundle, recommendations, trendInsight, locationName } = ctx;
  const top = recommendations.recommendations[0];
  const alt = recommendations.recommendations[1];
  const pm25 = bundle.current.pm2_5;
  const aqi = bundle.current.us_aqi;
  const catHi = translateCategoryHindi(bundle.current.us_aqi_category.label);
  const wind = bundle.weather.wind_speed_10m;

  if (/^(नमस्ते|हेलो|हाय|namaste|hi|hello|hey|help|मदद)\b/i.test(q)) {
    return `नमस्ते! मैं ${locationName} की हवा की गुणवत्ता से जुड़े आपके सवालों में मदद कर सकता हूँ। अभी यहाँ US AQI ${aqi !== null ? Math.round(aqi) : 'उपलब्ध नहीं'} (${catHi}) है${top ? `, और आज बाहर जाने के लिए सबसे साफ ${recommendations.duration_hours} घंटे का समय ${formatClock12(top.start)} से ${formatClock12(top.end)} तक है` : ''}। आप पूछ सकते हैं कि बाहर कब जाएं, प्रदूषण ज्यादा क्यों है, या आगे 24 घंटे का मौसम कैसा रहेगा।`;
  }

  if (/pm2\.?5|pm10|aqi|क्या है|मतलब|kya hai|matlab/.test(q)) {
    return `PM2.5 हवा में मौजूद बहुत छोटे कण होते हैं जो सांस के जरिए फेफड़ों तक पहुँच सकते हैं, जबकि US AQI 0 से 500 का एक पैमाना है जो हवा की कुल स्थिति बताता है। अभी ${locationName} में PM2.5 ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'उपलब्ध नहीं'} और US AQI ${aqi !== null ? Math.round(aqi) : 'उपलब्ध नहीं'} (${catHi}) है।`;
  }

  if (/कब|समय|बाहर|टहल|सैर|दौड़|व्यायाम|साइकिल|साफ|kab|samay|bahar|saaf|sair|daud|walk|run|best|when|window|clean/.test(q)) {
    if (!top) {
      return `अभी ${locationName} में PM2.5 ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'उपलब्ध नहीं'} है, और अभी ${recommendations.duration_hours} घंटे का पूरा पूर्वानुमान उपलब्ध नहीं है।`;
    }
    const compare =
      top.percent_better_than_avg > 0 && recommendations.baseline_24h_avg_pm25
        ? `, जो 24 घंटे के औसत (${recommendations.baseline_24h_avg_pm25} µg/m³) से लगभग ${top.percent_better_than_avg}% बेहतर है`
        : '';
    const altNote = alt
      ? ` इसके अलावा ${formatClock12(alt.start)} से ${formatClock12(alt.end)} का समय भी ${alt.average_pm25.toFixed(1)} µg/m³ के साथ अच्छा विकल्प है।`
      : '';
    return `${locationName} में ${recommendations.duration_hours} घंटे की बाहरी गतिविधि के लिए सबसे साफ समय ${formatClock12(top.start)} से ${formatClock12(top.end)} तक अनुमानित है, जहाँ औसत PM2.5 ${top.average_pm25.toFixed(1)} µg/m³ रहेगा${compare}।${altNote}`;
  }

  if (/मास्क|सुरक्षित|स्वास्थ्य|सांस|बच्च|mask|pehen|pehan|safe|health|theek|thik/.test(q)) {
    const windowTip = top
      ? ` अगर बाहर जाना जरूरी हो तो ${formatClock12(top.start)} से ${formatClock12(top.end)} के बीच प्रदूषण तुलनात्मक रूप से कम (${top.average_pm25.toFixed(1)} µg/m³) रहने की उम्मीद है।`
      : '';
    return `${locationName} में अभी US AQI ${aqi !== null ? Math.round(aqi) : 'उपलब्ध नहीं'} (${catHi}) और PM2.5 ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'उपलब्ध नहीं'} है। अधिक प्रदूषण के समय भारी व्यायाम कम करें और आवश्यकता होने पर मास्क का उपयोग करें।${windowTip}`;
  }

  if (/क्यों|ज्यादा|खराब|हवा|मौसम|बढ़|kyun|kyu|zyada|kharab|hawa|mausam|why|wind|high/.test(q)) {
    const windNote =
      wind !== null && wind < 8
        ? `अभी हवा की गति कम (${wind.toFixed(1)} km/h) है, इसलिए धूल और धुएं के कण धीरे-धीरे फैलते हैं।`
        : wind !== null
          ? `अभी हवा की गति ${wind.toFixed(1)} km/h है।`
          : 'हवा की गति अभी उपलब्ध नहीं है।';
    const peakNote =
      trendInsight.peak_hour && trendInsight.peak_pm25 !== null
        ? ` अगले 24 घंटों में प्रदूषण लगभग ${formatClock12(trendInsight.peak_hour)} के आसपास सबसे ज्यादा (${trendInsight.peak_pm25.toFixed(1)} µg/m³) और ${formatClock12(trendInsight.lowest_hour)} के आसपास सबसे कम (${trendInsight.lowest_pm25?.toFixed(1)} µg/m³) रहने की संभावना है।`
        : '';
    return `${locationName} में अभी PM2.5 ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'उपलब्ध नहीं'} (${catHi}) है। ${windNote}${peakNote}`;
  }

  if (/पूर्वानुमान|आगे|बदल|कम|कल|24|घंटे|aage|kal|kam|forecast|trend|change/.test(q)) {
    const dirHi =
      trendInsight.direction === 'Falling'
        ? 'अगले 24 घंटों में हवा की गुणवत्ता में सुधार होने की उम्मीद है।'
        : trendInsight.direction === 'Rising'
          ? 'अगले 24 घंटों में आगे चलकर प्रदूषण बढ़ सकता है।'
          : 'अगले 24 घंटों में प्रदूषण का स्तर लगभग स्थिर रहने का अनुमान है।';
    return `${dirHi} ${locationName} में सबसे साफ समय लगभग ${formatClock12(trendInsight.lowest_hour)} (${trendInsight.lowest_pm25 ?? 'N/A'} µg/m³) और सबसे अधिक प्रदूषण लगभग ${formatClock12(trendInsight.peak_hour)} (${trendInsight.peak_pm25 ?? 'N/A'} µg/m³) के पास रहेगा।`;
  }

  return `${locationName} में अभी हवा की स्थिति ${catHi} है (US AQI ${aqi !== null ? Math.round(aqi) : 'N/A'}, PM2.5 ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'N/A'})।${top ? ` बाहर जाने के लिए सबसे बेहतर ${recommendations.duration_hours} घंटे का समय ${formatClock12(top.start)} से ${formatClock12(top.end)} तक (${top.average_pm25.toFixed(1)} µg/m³) है।` : ''}`;
}

function answerEnglishGrounded(ctx: AssistantContext): string {
  const q = ctx.question.toLowerCase().trim();
  const { bundle, recommendations, trendInsight, locationName } = ctx;
  const top = recommendations.recommendations[0];
  const alt = recommendations.recommendations[1];
  const pm25 = bundle.current.pm2_5;
  const aqi = bundle.current.us_aqi;
  const category = bundle.current.us_aqi_category.label;
  const wind = bundle.weather.wind_speed_10m;

  if (/^(hi|hello|hey|good morning|good evening|help)\b/.test(q)) {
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
  const lang = detectResponseLanguage(ctx.question, ctx.language ?? 'auto');
  const facts = buildGroundedFacts(ctx, lang);
  const disclaimer = lang === 'hi' ? DISCLAIMER_HI : DISCLAIMER_EN;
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

      const languageInstruction =
        lang === 'hi'
          ? 'The user is communicating in Hindi/Hinglish. Reply strictly in clear, natural Hindi (Devanagari script).'
          : 'Detect the user question language and reply in that exact same language (English if English, Hindi in Devanagari if Hindi, etc.).';

      const systemPrompt = [
        'You are a friendly, clear outdoor air quality assistant for everyday users.',
        languageInstruction,
        'Answer using ONLY the provided live JSON data.',
        'Use plain spoken sentences without markdown asterisks or bullet lists so answers read and speak naturally.',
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
          language: /[\u0900-\u097F]/.test(text) ? 'hi' : lang,
          provider: 'amazon-bedrock',
          model_id: modelId,
          grounded_facts: facts,
          disclaimer,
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
    answer: lang === 'hi' ? answerHindiGrounded(ctx) : answerEnglishGrounded(ctx),
    language: lang,
    provider: 'grounded-local-engine',
    model_id: modelId ? `${modelId} (fallback)` : 'clear-air-assistant-multilingual-v2',
    grounded_facts: facts,
    disclaimer,
  };
}
