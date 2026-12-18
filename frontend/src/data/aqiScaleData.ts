import goodImg from '../assets/characters/aqi-good.jpg';
import moderateImg from '../assets/characters/aqi-moderate.jpg';
import sensitiveImg from '../assets/characters/aqi-sensitive.jpg';
import unhealthyImg from '../assets/characters/aqi-unhealthy.jpg';
import severeImg from '../assets/characters/aqi-severe.jpg';
import hazardousImg from '../assets/characters/aqi-hazardous.jpg';
import type { CurrentAirQuality, UsAqiCategory } from '../types/api';

export type ScaleMetricId = 'aqi' | 'pm25' | 'pm10' | 'o3' | 'co' | 'so2' | 'no2';

export interface ScaleTierDefinition {
  level: Exclude<UsAqiCategory['level'], 'unknown'>;
  name: string;
  subtitle?: string;
  color: string;
  image: string;
  healthImpact: string;
  outdoorTip: string;
}

export interface ScaleMetricDefinition {
  id: ScaleMetricId;
  label: string;
  shortLabel: string;
  unit: string;
  standardNote: string;
  /** Upper inclusive bounds for tiers [0..4]; tier 5 is everything above tier 4. */
  upperBounds: [number, number, number, number, number];
  ranges: [string, string, string, string, string, string];
  extractCurrent: (current: CurrentAirQuality | undefined) => number | null;
  formatValue: (value: number) => string;
}

export const AQI_SCALE_TIERS: ScaleTierDefinition[] = [
  {
    level: 'good',
    name: 'Good',
    color: '#22C55E',
    image: goodImg,
    healthImpact: 'Air quality is clean and fresh with little to no respiratory risk.',
    outdoorTip: 'Ideal for runs, kids’ outdoor play & open windows',
  },
  {
    level: 'moderate',
    name: 'Moderate',
    color: '#EAB308',
    image: moderateImg,
    healthImpact: 'Acceptable for most people; unusually sensitive individuals may feel mild irritation.',
    outdoorTip: 'Great for walks; pace intense workouts if sensitive',
  },
  {
    level: 'sensitive',
    name: 'Poor',
    subtitle: 'Sensitive Groups',
    color: '#F97316',
    image: sensitiveImg,
    healthImpact: 'Children, elders, and people with asthma face elevated throat or lung discomfort.',
    outdoorTip: 'Light mask & prefer cleaner forecast windows',
  },
  {
    level: 'unhealthy',
    name: 'Unhealthy',
    color: '#EF4444',
    image: unhealthyImg,
    healthImpact: 'Everyone may start feeling irritation, coughing, or reduced breathing comfort.',
    outdoorTip: 'Wear N95 outdoors & shorten heavy exertion',
  },
  {
    level: 'very_unhealthy',
    name: 'Severe',
    subtitle: 'Very Unhealthy',
    color: '#A855F7',
    image: severeImg,
    healthImpact: 'Health alert: significant breathing effects across all age groups outdoors.',
    outdoorTip: 'Move fitness indoors; keep a respirator handy',
  },
  {
    level: 'hazardous',
    name: 'Hazardous',
    color: '#7F1D1D',
    image: hazardousImg,
    healthImpact: 'Emergency pollution levels posing serious risk even during brief outdoor exposure.',
    outdoorTip: 'Stay indoors, seal drafts & run air purification',
  },
];

const formatFixedOne = (val: number) => val.toFixed(1);
const formatRounded = (val: number) => Math.round(val).toLocaleString('en-US');

export const AQI_SCALE_METRICS: ScaleMetricDefinition[] = [
  {
    id: 'aqi',
    label: 'AQI (US)',
    shortLabel: 'US AQI',
    unit: 'Index',
    standardNote: 'US EPA AQI standard (0–500+)',
    upperBounds: [50, 100, 150, 200, 300],
    ranges: ['0 – 50', '51 – 100', '101 – 150', '151 – 200', '201 – 300', '301 – 500+'],
    extractCurrent: (c) => c?.us_aqi ?? null,
    formatValue: formatRounded,
  },
  {
    id: 'pm25',
    label: 'PM2.5',
    shortLabel: 'PM2.5',
    unit: 'µg/m³',
    standardNote: 'Fine particulate matter · US EPA 24h scale (µg/m³)',
    upperBounds: [9.0, 35.4, 55.4, 125.4, 225.4],
    ranges: ['0 – 9.0', '9.1 – 35.4', '35.5 – 55.4', '55.5 – 125.4', '125.5 – 225.4', '225.5+'],
    extractCurrent: (c) => c?.pm2_5 ?? null,
    formatValue: formatFixedOne,
  },
  {
    id: 'pm10',
    label: 'PM10',
    shortLabel: 'PM10',
    unit: 'µg/m³',
    standardNote: 'Coarse dust & aerosols · US EPA 24h scale (µg/m³)',
    upperBounds: [54, 154, 254, 354, 424],
    ranges: ['0 – 54', '55 – 154', '155 – 254', '255 – 354', '355 – 424', '425+'],
    extractCurrent: (c) => c?.pm10 ?? null,
    formatValue: formatRounded,
  },
  {
    id: 'o3',
    label: 'O₃',
    shortLabel: 'Ozone',
    unit: 'µg/m³',
    standardNote: 'Ground-level ozone · 8h exposure bands (µg/m³)',
    upperBounds: [100, 137, 167, 206, 392],
    ranges: ['0 – 100', '101 – 137', '138 – 167', '168 – 206', '207 – 392', '393+'],
    extractCurrent: (c) => c?.ozone ?? null,
    formatValue: formatRounded,
  },
  {
    id: 'co',
    label: 'CO',
    shortLabel: 'CO',
    unit: 'µg/m³',
    standardNote: 'Carbon monoxide · 8h concentration bands (µg/m³)',
    upperBounds: [5000, 10800, 14200, 17600, 34800],
    ranges: [
      '0 – 5,000',
      '5,001 – 10,800',
      '10,801 – 14,200',
      '14,201 – 17,600',
      '17,601 – 34,800',
      '34,801+',
    ],
    extractCurrent: (c) => c?.carbon_monoxide ?? null,
    formatValue: formatRounded,
  },
  {
    id: 'so2',
    label: 'SO₂',
    shortLabel: 'SO₂',
    unit: 'µg/m³',
    standardNote: 'Sulphur dioxide · 1h concentration bands (µg/m³)',
    upperBounds: [92, 196, 485, 796, 1580],
    ranges: ['0 – 92', '93 – 196', '197 – 485', '486 – 796', '797 – 1,580', '1,581+'],
    extractCurrent: (c) => c?.sulphur_dioxide ?? null,
    formatValue: formatFixedOne,
  },
  {
    id: 'no2',
    label: 'NO₂',
    shortLabel: 'NO₂',
    unit: 'µg/m³',
    standardNote: 'Nitrogen dioxide · 24h ambient guideline (µg/m³)',
    upperBounds: [40, 80, 180, 280, 400],
    ranges: ['0 – 40', '41 – 80', '81 – 180', '181 – 280', '281 – 400', '401+'],
    extractCurrent: (c) => c?.nitrogen_dioxide ?? null,
    formatValue: formatFixedOne,
  },
];

export function resolveTierIndexForValue(
  metric: ScaleMetricDefinition,
  value: number | null
): number | null {
  if (value === null || !Number.isFinite(value)) return null;
  for (let i = 0; i < metric.upperBounds.length; i += 1) {
    if (value <= metric.upperBounds[i]) {
      return i;
    }
  }
  return 5;
}
