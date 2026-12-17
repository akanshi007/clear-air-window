import { ConverseCommand, type Message } from '@aws-sdk/client-bedrock-runtime';
import type { StatisticalTrendInsight } from '../engine/trendAnalysis.js';
import type {
  AirQualityBundle,
  AssistantResponse,
  HourlyForecastPoint,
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

interface PeriodSummary {
  morningPm25: number | null;
  afternoonPm25: number | null;
  eveningPm25: number | null;
  nightPm25: number | null;
  minTemp: number | null;
  maxTemp: number | null;
  maxRain: number | null;
}

const DISCLAIMER_EN =
  'Based on live Open-Meteo model forecasts — a helpful guide, not medical advice.';
const DISCLAIMER_HI =
  'यह लाइव Open-Meteo मॉडल पूर्वानुमान पर आधारित जानकारी है, चिकित्सीय सलाह नहीं है।';

const HINGLISH_HINT_RE =
  /\b(kya|kab|kaise|kyun|kyu|aaj|kal|bahar|hawa|pradushan|pradooshan|saaf|samay|kaun|kitna|kitni|batao|bataiye|kahan|jaana|jana|chalna|daudna|ghumne|pehen|pehan|mausam|accha|achha|kharab|behtar|shukriya|dhanyawad|namaste|hindi|sair|theek|thik|bachche|bache|bujurg|buzurg|barish|thand|shaam|subah|raat|khidki|ghar|khelna|kaisa|kaisi|chahiye|sakte|sakta|sakti)\b/i;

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

function avgFinite(nums: Array<number | null | undefined>): number | null {
  const valid = nums.filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
  if (valid.length === 0) return null;
  return Math.round((valid.reduce((s, n) => s + n, 0) / valid.length) * 10) / 10;
}

function summarizePeriods(hourly: HourlyForecastPoint[]): PeriodSummary {
  const upcoming = hourly.slice(0, 24);
  const byBucket = {
    morning: [] as number[],
    afternoon: [] as number[],
    evening: [] as number[],
    night: [] as number[],
  };
  const temps: number[] = [];
  const rains: number[] = [];

  for (const pt of upcoming) {
    const hour = Number((pt.time.split('T')[1] || '00').split(':')[0]);
    if (typeof pt.pm2_5 === 'number' && Number.isFinite(pt.pm2_5)) {
      if (hour >= 6 && hour < 12) byBucket.morning.push(pt.pm2_5);
      else if (hour >= 12 && hour < 17) byBucket.afternoon.push(pt.pm2_5);
      else if (hour >= 17 && hour < 22) byBucket.evening.push(pt.pm2_5);
      else byBucket.night.push(pt.pm2_5);
    }
    if (typeof pt.temperature_2m === 'number' && Number.isFinite(pt.temperature_2m)) {
      temps.push(pt.temperature_2m);
    }
    if (typeof pt.precipitation === 'number' && Number.isFinite(pt.precipitation)) {
      rains.push(pt.precipitation);
    }
  }

  return {
    morningPm25: avgFinite(byBucket.morning),
    afternoonPm25: avgFinite(byBucket.afternoon),
    eveningPm25: avgFinite(byBucket.evening),
    nightPm25: avgFinite(byBucket.night),
    minTemp: temps.length ? Math.round(Math.min(...temps) * 10) / 10 : null,
    maxTemp: temps.length ? Math.round(Math.max(...temps) * 10) / 10 : null,
    maxRain: rains.length ? Math.round(Math.max(...rains) * 10) / 10 : null,
  };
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

function buildGroundedFacts(ctx: AssistantContext, lang: 'en' | 'hi', periods: PeriodSummary): string[] {
  const { bundle, recommendations, locationName } = ctx;
  const facts: string[] = [];
  const top = recommendations.recommendations[0];

  if (lang === 'hi') {
    if (bundle.current.pm2_5 !== null) {
      facts.push(
        `${locationName}: अभी PM2.5 ${bundle.current.pm2_5.toFixed(1)} µg/m³ और US AQI ${bundle.current.us_aqi ?? 'उपलब्ध नहीं'} (${translateCategoryHindi(bundle.current.us_aqi_category.label)}) है।`
      );
    }
    if (bundle.weather.temperature_2m !== null || bundle.weather.wind_speed_10m !== null) {
      facts.push(
        `मौसम: तापमान ${bundle.weather.temperature_2m?.toFixed(1) ?? 'N/A'}°C, हवा की गति ${bundle.weather.wind_speed_10m?.toFixed(1) ?? 'N/A'} km/h, नमी ${bundle.weather.relative_humidity_2m ?? 'N/A'}%।`
      );
    }
    if (top) {
      facts.push(
        `सबसे साफ ${recommendations.duration_hours} घंटे का समय: ${formatClock12(top.start)} से ${formatClock12(top.end)} (औसत PM2.5 ${top.average_pm25.toFixed(1)} µg/m³)।`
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
      `Cleanest ${recommendations.duration_hours}h window: ${formatClock12(top.start)} to ${formatClock12(top.end)} (avg PM2.5 ${top.average_pm25.toFixed(1)} µg/m³).`
    );
  }
  if (periods.morningPm25 !== null || periods.eveningPm25 !== null) {
    facts.push(
      `Day periods PM2.5 avg — Morning: ${periods.morningPm25 ?? 'N/A'}, Afternoon: ${periods.afternoonPm25 ?? 'N/A'}, Evening: ${periods.eveningPm25 ?? 'N/A'} µg/m³.`
    );
  }
  return facts;
}

function answerHindiGrounded(ctx: AssistantContext, periods: PeriodSummary): string {
  const q = ctx.question.toLowerCase().trim();
  const { bundle, recommendations, trendInsight, locationName } = ctx;
  const top = recommendations.recommendations[0];
  const alt = recommendations.recommendations[1];
  const pm25 = bundle.current.pm2_5;
  const aqi = bundle.current.us_aqi;
  const catHi = translateCategoryHindi(bundle.current.us_aqi_category.label);
  const temp = bundle.weather.temperature_2m;
  const wind = bundle.weather.wind_speed_10m;
  const rain = periods.maxRain;

  const isElevated = aqi !== null && aqi > 100;
  const isHigh = aqi !== null && aqi > 150;
  const bestTimePhrase = top
    ? `${formatClock12(top.start)} से ${formatClock12(top.end)} (औसत PM2.5 ${top.average_pm25.toFixed(1)} µg/m³)`
    : 'अगले साफ समय';

  if (/^(नमस्ते|हेलो|हाय|namaste|hi|hello|hey|help|मदद)\b/i.test(q)) {
    return `नमस्ते! मैं ${locationName} के मौसम और हवा के बारे में आपके हर सवाल में मदद कर सकता हूँ। अभी यहाँ US AQI ${aqi !== null ? Math.round(aqi) : 'उपलब्ध नहीं'} (${catHi}) और तापमान ${temp !== null ? `${temp.toFixed(1)}°C` : 'उपलब्ध नहीं'} है। आप बच्चों के खेलने, बुजुर्गों की सैर, पार्टी, मौसम, या बाहर जाने के सही समय के बारे में कुछ भी पूछ सकते हैं।`;
  }

  // Parents asking about children playing outside
  if (/बच्च|बेटा|बेटी|खेल|पार्क|स्कूल|शिशु|bachch|bache|child|kid|play|park|school/.test(q)) {
    const tempTip =
      temp !== null && temp < 15
        ? ` मौसम थोड़ा ठंडा (${temp.toFixed(1)}°C) है, इसलिए हल्के गर्म कपड़े पहनाएं।`
        : '';
    if (isHigh) {
      return `अभी ${locationName} में हवा की स्थिति ${catHi} (US AQI ${Math.round(aqi!)}, PM2.5 ${pm25?.toFixed(1) ?? 'N/A'} µg/m³) है, इसलिए बच्चों को अभी लंबे समय तक बाहर खेलने देना ठीक नहीं होगा — घर के अंदर खेलना बेहतर है।${top ? ` अगर बाहर ले जाना हो तो ${bestTimePhrase} के बीच प्रदूषण तुलनात्मक रूप से कम रहेगा।` : ''}${tempTip}`;
    }
    if (isElevated) {
      return `${locationName} में अभी US AQI ${Math.round(aqi!)} (${catHi}) है। बच्चे थोड़ी देर के लिए बाहर खेल सकते हैं, लेकिन भारी दौड़-भाग सीमित रखें।${top ? ` आज खेलने के लिए सबसे साफ समय ${bestTimePhrase} रहेगा।` : ''}${tempTip}`;
    }
    return `हाँ, ${locationName} में अभी हवा ${catHi} (US AQI ${aqi !== null ? Math.round(aqi) : 'N/A'}) है, इसलिए बच्चे बाहर पार्क में आराम से खेल सकते हैं।${top ? ` सबसे साफ समय ${bestTimePhrase} रहेगा।` : ''}${tempTip}`;
  }

  // Elders / Senior Citizens walk
  if (/बुजुर्ग|दादा|दादी|नाना|नानी|वरिष्ठ|माता|पिता|bujurg|buzurg|elder|senior|grandparent/.test(q)) {
    const morningVsAfternoon =
      periods.morningPm25 !== null && periods.afternoonPm25 !== null && periods.afternoonPm25 + 5 < periods.morningPm25
        ? ` सर्दियों में सुबह की अपेक्षा दोपहर में (${periods.afternoonPm25} µg/m³) हवा ज्यादा साफ रहती है।`
        : '';
    if (isHigh) {
      return `अभी ${locationName} में US AQI ${Math.round(aqi!)} (${catHi}) है, इसलिए बुजुर्गों के लिए अभी बाहर टहलना ठीक नहीं रहेगा — घर के अंदर हल्की सैर करना सुरक्षित विकल्प है।${top ? ` यदि बाहर जाना जरूरी हो तो ${bestTimePhrase} के बीच धीमी गति से टहलना तुलनात्मक रूप से बेहतर रहेगा।` : ''}${morningVsAfternoon}`;
    }
    return `${locationName} में अभी US AQI ${aqi !== null ? Math.round(aqi) : 'N/A'} (${catHi}) और तापमान ${temp !== null ? `${temp.toFixed(1)}°C` : 'N/A'} है। बुजुर्ग हल्की सैर के लिए ${top ? `${bestTimePhrase} का समय चुन सकते हैं` : 'बाहर जा सकते हैं'}।${morningVsAfternoon} यदि सांस लेने में किसी को असुविधा हो तो डॉक्टर की सलाह लें।`;
  }

  // Party / Picnic / Gathering / Christmas event
  if (/पार्टी|पिकनिक|समारोह|दावत|छत|बगीच|क्रिसमस|शादी|party|picnic|terrace|rooftop|christmas|event|celebrat/.test(q)) {
    const eveningPm = periods.eveningPm25 ?? pm25;
    const rainNote =
      rain !== null && rain > 0.2
        ? ` अगले 24 घंटों में हल्की बारिश (${rain.toFixed(1)} mm/h) की संभावना है, इसलिए ढकी हुई जगह चुनें।`
        : ' बारिश की कोई खास संभावना नहीं है।';
    const tempNote =
      temp !== null
        ? temp < 16
          ? ` तापमान ${temp.toFixed(1)}°C के आसपास ठंडा रहेगा, इसलिए गर्म कपड़ों या हीटर का ध्यान रखें।`
          : ` तापमान ${temp.toFixed(1)}°C के आसपास आरामदायक रहेगा।`
        : '';
    if ((eveningPm !== null && eveningPm > 75) || isHigh) {
      return `${locationName} में छत या खुली जगह पर पार्टी करने के लिए हवा अभी थोड़ी भारी है — शाम का अनुमानित PM2.5 ${eveningPm?.toFixed(1) ?? 'N/A'} µg/m³ और US AQI ${aqi ?? 'N/A'} (${catHi}) है। इनडोर या आंशिक रूप से बंद जगह में पार्टी रखना ज्यादा आरामदायक रहेगा, या दिन में ${bestTimePhrase} का समय चुनें।${rainNote}${tempNote}`;
    }
    return `${locationName} में पार्टी या गेट-टुगेदर के लिए मौसम ठीक है! शाम का अनुमानित PM2.5 ${eveningPm?.toFixed(1) ?? 'N/A'} µg/m³ और हवा की स्थिति ${catHi} है।${rainNote}${tempNote}`;
  }

  // Weather / Rain / Cold / Jacket / Umbrella
  if (/बारिश|ठंड|गर्मी|जैकेट|स्वेटर|छाता|मौसम|तापमान|नमी|barish|thand|mausam|weather|rain|cold|hot|jacket|umbrella|temp/.test(q)) {
    const rainInfo =
      rain !== null && rain > 0.2
        ? `अगले 24 घंटों में ${rain.toFixed(1)} mm/h तक बारिश हो सकती है, इसलिए छाता साथ रखें।`
        : 'अगले 24 घंटों में बारिश के आसार नहीं हैं।';
    const tempRange =
      periods.minTemp !== null && periods.maxTemp !== null
        ? ` आज तापमान ${periods.minTemp}°C से ${periods.maxTemp}°C के बीच रहने की उम्मीद है।`
        : '';
    const clothes =
      temp !== null && temp <= 17
        ? ' हवा ठंडी है, बाहर जाते समय जैकेट या स्वेटर जरूर पहनें।'
        : '';
    return `${locationName} में अभी तापमान ${temp !== null ? `${temp.toFixed(1)}°C` : 'N/A'}, नमी ${bundle.weather.relative_humidity_2m ?? 'N/A'}%, और हवा की गति ${wind !== null ? `${wind.toFixed(1)} km/h` : 'N/A'} है।${tempRange} ${rainInfo}${clothes}`;
  }

  // Morning vs Evening comparison
  if (/सुबह|शाम|दोपहर|रात|subah|shaam|raat|morning|evening|afternoon|tonight/.test(q)) {
    return `${locationName} में अलग-अलग समय का अनुमानित औसत PM2.5: सुबह ${periods.morningPm25 ?? 'N/A'} µg/m³, दोपहर ${periods.afternoonPm25 ?? 'N/A'} µg/m³, और शाम ${periods.eveningPm25 ?? 'N/A'} µg/m³ है।${top ? ` सबसे साफ ${recommendations.duration_hours} घंटे का समय ${bestTimePhrase} रहेगा।` : ''}`;
  }

  // Home / Windows / Purifier / Mask
  if (/खिड़की|घर|प्यूरीफायर|मास्क|khidki|ghar|window|purifier|mask/.test(q)) {
    const maskTip = isElevated
      ? 'बाहर जाने पर N95 मास्क पहनना मददगार हो सकता है।'
      : 'सामान्य लोगों के लिए आमतौर पर मास्क की जरूरत नहीं है, फिर भी संवेदनशील लोग सावधानी रख सकते हैं।';
    return `${locationName} में अभी US AQI ${aqi ?? 'N/A'} (${catHi}) है। घर की खिड़कियाँ प्रदूषण के उच्च समय (${formatClock12(trendInsight.peak_hour)}) में बंद रखें और वेंटिलेशन के लिए ${top ? `${bestTimePhrase} के बीच` : 'साफ समय में'} थोड़ी देर खोलें। ${maskTip}`;
  }

  // Explain PM2.5 / AQI
  if (/pm2\.?5|pm10|aqi|क्या है|मतलब|kya hai|matlab/.test(q)) {
    return `PM2.5 हवा में मौजूद बहुत बारीक कण होते हैं जो सांस के साथ अंदर जा सकते हैं, और US AQI 0 से 500 का पैमाना है जो हवा की गुणवत्ता दर्शाता है। अभी ${locationName} में PM2.5 ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'N/A'} और US AQI ${aqi !== null ? Math.round(aqi) : 'N/A'} (${catHi}) है।`;
  }

  // Best time / outdoor activity / commute / walk / jog / cycle
  if (/कब|समय|बाहर|टहल|सैर|दौड़|व्यायाम|साइकिल|साफ|ऑफिस|कॉलेज|kab|samay|bahar|saaf|sair|daud|walk|run|best|when|window|clean|jog|cycl/.test(q)) {
    if (!top) {
      return `अभी ${locationName} में PM2.5 ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'N/A'} है, और अभी पूरे ${recommendations.duration_hours} घंटे के स्लॉट उपलब्ध नहीं हैं।`;
    }
    const compare =
      top.percent_better_than_avg > 0 && recommendations.baseline_24h_avg_pm25
        ? `, जो 24 घंटे के औसत (${recommendations.baseline_24h_avg_pm25} µg/m³) से ${top.percent_better_than_avg}% बेहतर है`
        : '';
    const altNote = alt
      ? ` दूसरा अच्छा विकल्प ${formatClock12(alt.start)} से ${formatClock12(alt.end)} (${alt.average_pm25.toFixed(1)} µg/m³) है।`
      : '';
    return `${locationName} में ${recommendations.duration_hours} घंटे के लिए बाहर जाने का सबसे साफ समय ${bestTimePhrase} है${compare}।${altNote}`;
  }

  // Why high / trend
  if (/क्यों|ज्यादा|खराब|बढ़|पूर्वानुमान|आगे|कल|kyun|kyu|zyada|kharab|trend|forecast|why|high/.test(q)) {
    const windNote =
      wind !== null && wind < 8
        ? `हवा की गति कम (${wind.toFixed(1)} km/h) होने से प्रदूषण के कण जल्दी नहीं फैल पा रहे हैं।`
        : wind !== null
          ? `हवा की गति ${wind.toFixed(1)} km/h है।`
          : '';
    return `${locationName} में अभी PM2.5 ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'N/A'} (${catHi}) है। ${windNote} अगले 24 घंटों में सबसे साफ समय ${formatClock12(trendInsight.lowest_hour)} (${trendInsight.lowest_pm25 ?? 'N/A'} µg/m³) और सबसे ज्यादा प्रदूषण ${formatClock12(trendInsight.peak_hour)} (${trendInsight.peak_pm25 ?? 'N/A'} µg/m³) के आसपास रहने का अनुमान है।`;
  }

  return `${locationName} में अभी हवा ${catHi} है (US AQI ${aqi !== null ? Math.round(aqi) : 'N/A'}, PM2.5 ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'N/A'}) और तापमान ${temp !== null ? `${temp.toFixed(1)}°C` : 'N/A'} है।${top ? ` बाहर जाने या बच्चों के खेलने के लिए सबसे साफ ${recommendations.duration_hours} घंटे का समय ${bestTimePhrase} रहेगा।` : ''}`;
}

function answerEnglishGrounded(ctx: AssistantContext, periods: PeriodSummary): string {
  const q = ctx.question.toLowerCase().trim();
  const { bundle, recommendations, trendInsight, locationName } = ctx;
  const top = recommendations.recommendations[0];
  const alt = recommendations.recommendations[1];
  const pm25 = bundle.current.pm2_5;
  const aqi = bundle.current.us_aqi;
  const category = bundle.current.us_aqi_category.label;
  const temp = bundle.weather.temperature_2m;
  const wind = bundle.weather.wind_speed_10m;
  const rain = periods.maxRain;

  const isElevated = aqi !== null && aqi > 100;
  const isHigh = aqi !== null && aqi > 150;
  const bestSlot = top
    ? `${formatClock12(top.start)} to ${formatClock12(top.end)} (avg PM2.5 ${top.average_pm25.toFixed(1)} µg/m³)`
    : 'the cleanest upcoming slot';

  if (/^(hi|hello|hey|good morning|good evening|help)\b/.test(q)) {
    return `Hello! I can help anyone in ${locationName} — parents, elders, joggers, or party planners — decide when to head out. Right now the air is ${category} (US AQI ${aqi !== null ? Math.round(aqi) : 'N/A'}) and temperature is ${temp !== null ? `${temp.toFixed(1)}°C` : 'N/A'}. Ask me if kids can play outside, if elders can take a walk, about hosting a party, or about today's weather.`;
  }

  // Parents asking about children playing outside
  if (/\b(kid|kids|child|children|son|daughter|baby|toddler|play|playground|park|school)\b/.test(q)) {
    const tempTip =
      temp !== null && temp < 15
        ? ` It is also chilly (${temp.toFixed(1)}°C), so dress them in a warm layer.`
        : '';
    if (isHigh) {
      return `Right now ${locationName}'s air is ${category} (US AQI ${Math.round(aqi!)}, PM2.5 ${pm25?.toFixed(1) ?? 'N/A'} µg/m³), so indoor play is a better choice for children right now.${top ? ` If they do go out for a short break, ${bestSlot} is forecast to have the lowest pollution today.` : ''}${tempTip}`;
    }
    if (isElevated) {
      return `${locationName} is at US AQI ${Math.round(aqi!)} (${category}), which can affect sensitive kids during active play. Short outdoor play is okay, or wait for the cleaner window from ${bestSlot}.${tempTip}`;
    }
    return `Yes, air quality in ${locationName} is currently ${category} (US AQI ${aqi !== null ? Math.round(aqi) : 'N/A'}), so children can comfortably play outside.${top ? ` The cleanest ${recommendations.duration_hours}-hour stretch today is ${bestSlot}.` : ''}${tempTip}`;
  }

  // Elders / Senior citizens walk
  if (/\b(elder|elders|elderly|senior|seniors|grandparent|grandparents|grandma|grandpa|old|aged|parents)\b/.test(q)) {
    const morningNote =
      periods.morningPm25 !== null && periods.afternoonPm25 !== null && periods.afternoonPm25 + 5 < periods.morningPm25
        ? ` Notice that afternoon air (${periods.afternoonPm25} µg/m³) is cleaner than early morning (${periods.morningPm25} µg/m³) today.`
        : '';
    if (isHigh) {
      return `Air quality in ${locationName} is currently ${category} (US AQI ${Math.round(aqi!)}), so it is safer for elderly people to skip strenuous outdoor walks right now and stretch indoors instead.${top ? ` If going out, aim for a gentle walk during ${bestSlot}.` : ''}${morningNote} This is forecast guidance rather than medical advice.`;
    }
    return `For elderly people in ${locationName}, current air quality is ${category} (US AQI ${aqi !== null ? Math.round(aqi) : 'N/A'}) and temperature is ${temp !== null ? `${temp.toFixed(1)}°C` : 'N/A'}.${top ? ` The gentlest, cleanest window for a walk is ${bestSlot}.` : ''}${morningNote}`;
  }

  // Outdoor parties, picnics, gatherings, Christmas events
  if (/\b(party|partying|parties|picnic|rooftop|terrace|garden|wedding|gathering|bbq|christmas|celebrat|event|hangout)\b/.test(q)) {
    const eveningPm = periods.eveningPm25 ?? pm25;
    const rainNote =
      rain !== null && rain > 0.2
        ? ` Light rain (up to ${rain.toFixed(1)} mm/h) is also possible over the next 24 hours, so a covered venue is safer.`
        : ' No significant rain is forecast.';
    const tempNote =
      temp !== null
        ? temp < 16
          ? ` Temperatures around ${temp.toFixed(1)}°C will feel cool, so plan warm layers or outdoor heaters.`
          : ` Temperature around ${temp.toFixed(1)}°C should feel comfortable.`
        : '';
    if ((eveningPm !== null && eveningPm > 75) || isHigh) {
      return `For an outdoor or rooftop party in ${locationName}, air quality may feel hazy — evening PM2.5 is forecast around ${eveningPm?.toFixed(1) ?? 'N/A'} µg/m³ (current US AQI ${aqi ?? 'N/A'}, ${category}). An indoor or semi-covered gathering is a better fit, or schedule outdoor time around ${bestSlot}.${rainNote}${tempNote}`;
    }
    return `Conditions look reasonable for a party or gathering in ${locationName}, with evening PM2.5 around ${eveningPm?.toFixed(1) ?? 'N/A'} µg/m³ (${category}).${rainNote}${tempNote}`;
  }

  // Weather, rain, cold, clothing, umbrella
  if (/\b(weather|rain|umbrella|cold|chilly|warm|hot|jacket|sweater|coat|humidity|fog|temperature)\b/.test(q)) {
    const rainText =
      rain !== null && rain > 0.2
        ? `Rain up to ${rain.toFixed(1)} mm/h is possible in the next 24 hours, so carry an umbrella.`
        : 'No significant rain is expected over the next 24 hours.';
    const rangeText =
      periods.minTemp !== null && periods.maxTemp !== null
        ? ` Today's temperature ranges from ${periods.minTemp}°C to ${periods.maxTemp}°C.`
        : '';
    const clothes =
      temp !== null && temp <= 17
        ? ' Bring a jacket or sweater, especially in the evening.'
        : '';
    return `${locationName} is currently ${temp !== null ? `${temp.toFixed(1)}°C` : 'N/A'} with ${bundle.weather.relative_humidity_2m ?? 'N/A'}% humidity and wind at ${wind !== null ? `${wind.toFixed(1)} km/h` : 'N/A'}.${rangeText} ${rainText}${clothes}`;
  }

  // Morning vs Afternoon vs Evening comparison
  if (/\b(morning|afternoon|evening|tonight|night)\b/.test(q) && !/best|when/.test(q)) {
    return `In ${locationName}, average predicted PM2.5 across the day is: Morning ${periods.morningPm25 ?? 'N/A'} µg/m³, Afternoon ${periods.afternoonPm25 ?? 'N/A'} µg/m³, Evening ${periods.eveningPm25 ?? 'N/A'} µg/m³, and Night ${periods.nightPm25 ?? 'N/A'} µg/m³.${top ? ` Your cleanest ${recommendations.duration_hours}-hour window overall is ${bestSlot}.` : ''}`;
  }

  // Home ventilation, windows, air purifier, mask
  if (/\b(window|windows|home|indoor|indoors|purifier|mask|n95|ventilation)\b/.test(q)) {
    const maskTip = isElevated
      ? ' Wearing a well-fitting N95 mask outdoors can help reduce particle exposure.'
      : ' Most people do not need a mask right now, though sensitive groups can take extra care.';
    return `In ${locationName} (US AQI ${aqi ?? 'N/A'}, ${category}), keep windows closed around peak pollution near ${formatClock12(trendInsight.peak_hour)} and ventilate briefly during ${bestSlot}.${maskTip}`;
  }

  // Explanations for PM2.5 / AQI
  if (/what is pm2\.?5|what is pm10|what is aqi|mean|explain/.test(q)) {
    return `PM2.5 refers to tiny airborne particles under 2.5 micrometers that can enter the lungs, while US AQI is a 0 to 500 scale summarizing overall air quality. Right now in ${locationName}, PM2.5 is ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'unavailable'} and US AQI is ${aqi !== null ? Math.round(aqi) : 'unavailable'} (${category}).`;
  }

  // Best time / exercise / commute / dog walk / sports
  if (/best|when|window|walk|run|jog|cycl|exercis|gym|sport|dog|pet|commut|office|college|out|clean|now/.test(q)) {
    if (!top) {
      return `Right now in ${locationName}, PM2.5 is ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'unavailable'}, and there are not enough complete forecast hours to pick a ${recommendations.duration_hours}-hour window.`;
    }
    const compare =
      top.percent_better_than_avg > 0 && recommendations.baseline_24h_avg_pm25
        ? `, which is ${top.percent_better_than_avg}% cleaner than the 24-hour average of ${recommendations.baseline_24h_avg_pm25} µg/m³`
        : '';
    const altNote = alt
      ? ` Another good option is ${formatClock12(alt.start)} to ${formatClock12(alt.end)} (${alt.average_pm25.toFixed(1)} µg/m³).`
      : '';
    const caution = isHigh
      ? ' Because overall AQI is Unhealthy right now, keep outdoor exertion light or indoors.'
      : '';
    return `For a ${recommendations.duration_hours}-hour outing in ${locationName}, the cleanest forecast window is ${bestSlot}${compare}.${altNote}${caution}`;
  }

  // Why pollution is high / wind / dispersion
  if (/why|high|pollut|bad|spike|wind|smog|haze/.test(q)) {
    const windNote =
      wind !== null && wind < 8
        ? `Wind speed is low at ${wind.toFixed(1)} km/h, so pollutants disperse slowly.`
        : wind !== null
          ? `Wind speed is ${wind.toFixed(1)} km/h, helping move air around.`
          : 'Wind speed data is currently unavailable.';
    const peakNote =
      trendInsight.peak_hour && trendInsight.peak_pm25 !== null
        ? ` Pollution peaks around ${formatClock12(trendInsight.peak_hour)} (${trendInsight.peak_pm25.toFixed(1)} µg/m³) and dips lowest near ${formatClock12(trendInsight.lowest_hour)} (${trendInsight.lowest_pm25?.toFixed(1)} µg/m³).`
        : '';
    return `${locationName} currently has PM2.5 at ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'unavailable'} (${category}). ${windNote}${peakNote}`;
  }

  // Forecast / trend / later
  if (/trend|chang|forecast|later|tomorrow|24|hour|better|worse/.test(q)) {
    const dir =
      trendInsight.direction === 'Falling'
        ? 'Air quality is expected to improve over the next 24 hours.'
        : trendInsight.direction === 'Rising'
          ? 'Pollution is expected to increase later in the next 24 hours.'
          : 'Pollution levels are forecast to stay fairly steady over the next 24 hours.';
    return `${dir} In ${locationName}, the cleanest hour is around ${formatClock12(trendInsight.lowest_hour)} (${trendInsight.lowest_pm25 ?? 'N/A'} µg/m³) and the highest is around ${formatClock12(trendInsight.peak_hour)} (${trendInsight.peak_pm25 ?? 'N/A'} µg/m³).`;
  }

  return `In ${locationName}, air quality is currently ${category} (US AQI ${aqi !== null ? Math.round(aqi) : 'N/A'}, PM2.5 ${pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'N/A'}) and temperature is ${temp !== null ? `${temp.toFixed(1)}°C` : 'N/A'}.${top ? ` The cleanest ${recommendations.duration_hours}-hour window to go outside is ${bestSlot}.` : ''}`;
}

export async function askPollutionAssistant(ctx: AssistantContext): Promise<AssistantResponse> {
  const lang = detectResponseLanguage(ctx.question, ctx.language ?? 'auto');
  const periods = summarizePeriods(ctx.bundle.hourly);
  const facts = buildGroundedFacts(ctx, lang, periods);
  const disclaimer = lang === 'hi' ? DISCLAIMER_HI : DISCLAIMER_EN;
  const modelId = process.env.BEDROCK_MODEL_ID?.trim();

  if (modelId) {
    try {
      const compactContext = {
        location: ctx.locationName,
        current: ctx.bundle.current,
        weather: ctx.bundle.weather,
        day_periods: periods,
        trend_analysis: ctx.trendInsight,
        recommendations: ctx.recommendations.recommendations.slice(0, 3),
        baseline_24h_avg_pm25: ctx.recommendations.baseline_24h_avg_pm25,
      };

      const languageInstruction =
        lang === 'hi'
          ? 'The user is communicating in Hindi/Hinglish. Reply strictly in clear, natural Hindi (Devanagari script).'
          : 'Detect the user question language and reply in that exact same language (English if English, Hindi in Devanagari if Hindi, etc.).';

      const systemPrompt = [
        'You are a warm, practical everyday air-quality & weather assistant for families, kids, elders, commuters, and event planners.',
        languageInstruction,
        'Answer using ONLY the provided live JSON data (current air, weather, day_periods, recommendations, trend_analysis).',
        'Handle questions about children playing outside, elderly walks, outdoor parties/gatherings, clothing/rain/cold weather, home ventilation/masks, and best outdoor hours practically and empathetically.',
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
    answer: lang === 'hi' ? answerHindiGrounded(ctx, periods) : answerEnglishGrounded(ctx, periods),
    language: lang,
    provider: 'grounded-local-engine',
    model_id: modelId ? `${modelId} (fallback)` : 'clear-air-assistant-multilingual-v3',
    grounded_facts: facts,
    disclaimer,
  };
}
