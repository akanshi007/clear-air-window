import type { UsAqiCategory } from '../types/domain.js';

/**
 * Maps US EPA AQI values (returned directly by Open-Meteo `us_aqi`) to official category labels.
 * Never compute Indian National AQI from PM2.5 alone.
 */
export function categorizeUsAqi(usAqi: number | null | undefined): UsAqiCategory {
  if (usAqi === null || usAqi === undefined || !Number.isFinite(usAqi)) {
    return {
      label: 'Unavailable',
      range: 'N/A',
      level: 'unknown',
      guidance: 'US AQI value is currently unavailable for this reading.',
    };
  }

  if (usAqi <= 50) {
    return {
      label: 'Good',
      range: '0–50',
      level: 'good',
      guidance: 'Modelled air quality is satisfactory under the US AQI scale.',
    };
  }
  if (usAqi <= 100) {
    return {
      label: 'Moderate',
      range: '51–100',
      level: 'moderate',
      guidance: 'Acceptable overall; unusually sensitive individuals should monitor symptoms.',
    };
  }
  if (usAqi <= 150) {
    return {
      label: 'Unhealthy for Sensitive Groups',
      range: '101–150',
      level: 'sensitive',
      guidance: 'Sensitive groups should prefer lower-pollution time windows and shorter exertion.',
    };
  }
  if (usAqi <= 200) {
    return {
      label: 'Unhealthy',
      range: '151–200',
      level: 'unhealthy',
      guidance: 'Consider reducing prolonged outdoor exertion; check comparatively cleaner windows.',
    };
  }
  if (usAqi <= 300) {
    return {
      label: 'Very Unhealthy',
      range: '201–300',
      level: 'very_unhealthy',
      guidance: 'Elevated pollution forecast; limit outdoor activities where possible.',
    };
  }
  return {
    label: 'Hazardous',
    range: '301+',
    level: 'hazardous',
    guidance: 'Severe pollution levels forecast; avoid strenuous outdoor activity.',
  };
}
