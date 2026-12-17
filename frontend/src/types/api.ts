export interface LocationPoint {
  name: string;
  country?: string;
  admin1?: string;
  lat: number;
  lon: number;
  timezone?: string;
}

export interface SavedLocation extends LocationPoint {
  id: string;
  tag: 'Home' | 'College' | 'Office' | 'Favourite';
}

export interface UsAqiCategory {
  label:
    | 'Good'
    | 'Moderate'
    | 'Unhealthy for Sensitive Groups'
    | 'Unhealthy'
    | 'Very Unhealthy'
    | 'Hazardous'
    | 'Unavailable';
  range: string;
  level: 'good' | 'moderate' | 'sensitive' | 'unhealthy' | 'very_unhealthy' | 'hazardous' | 'unknown';
  guidance: string;
}

export interface CurrentAirQuality {
  pm2_5: number | null;
  pm10: number | null;
  carbon_monoxide: number | null;
  nitrogen_dioxide: number | null;
  sulphur_dioxide: number | null;
  ozone: number | null;
  us_aqi: number | null;
  european_aqi: number | null;
  us_aqi_category: UsAqiCategory;
  measured_at: string;
}

export interface WeatherSnapshot {
  temperature_2m: number | null;
  relative_humidity_2m: number | null;
  precipitation: number | null;
  wind_speed_10m: number | null;
  wind_direction_10m: number | null;
  time: string;
}

export interface HourlyForecastPoint {
  time: string;
  pm2_5: number | null;
  pm10: number | null;
  carbon_monoxide: number | null;
  nitrogen_dioxide: number | null;
  sulphur_dioxide: number | null;
  ozone: number | null;
  us_aqi: number | null;
  european_aqi: number | null;
  temperature_2m: number | null;
  wind_speed_10m: number | null;
  precipitation: number | null;
}

export interface TimeWindowRecommendation {
  rank: number;
  start: string;
  end: string;
  duration_hours: number;
  average_pm25: number;
  average_pm10: number | null;
  average_us_aqi: number | null;
  percent_better_than_avg: number;
  wind_speed_avg: number | null;
  precipitation_max: number | null;
  reason: string;
  confidence: 'High' | 'Medium';
}

export interface ApiMeta {
  source: string;
  data_type: 'model_forecast' | 'station_observation' | 'geocoding';
  aqi_methodology?: string;
  fetched_at: string;
  cache_hit: boolean;
  stale: boolean;
}

export interface AirQualityResponseData {
  location: LocationPoint;
  current: CurrentAirQuality;
  weather: WeatherSnapshot;
  cpcb_stations: CpcbStationReading[];
}

export interface StatisticalTrendInsight {
  direction: 'Rising' | 'Falling' | 'Stable' | 'Unknown';
  change_percent: number | null;
  peak_hour: string | null;
  peak_pm25: number | null;
  lowest_hour: string | null;
  lowest_pm25: number | null;
  spike_hours: string[];
  summary: string;
}

export interface ForecastResponseData {
  location: LocationPoint;
  hours: number;
  trend: 'Rising' | 'Falling' | 'Stable' | 'Unknown';
  trend_analysis?: StatisticalTrendInsight;
  hourly: HourlyForecastPoint[];
}

export interface RecommendationsResponseData {
  location: string;
  duration_hours: number;
  evaluated_hours: number;
  baseline_24h_avg_pm25: number | null;
  recommendations: TimeWindowRecommendation[];
  disclaimer: string;
  limitations: string[];
}

export interface CpcbStationReading {
  id: string;
  station_name: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  pollutant_id: string;
  pollutant_avg: number | null;
  last_update: string;
  source: 'CPCB / data.gov.in';
  data_type: 'station_observation';
}

export interface CityComparisonItem {
  name: string;
  lat: number;
  lon: number;
  timezone: string;
  current: CurrentAirQuality;
  weather: WeatherSnapshot;
  trend: 'Rising' | 'Falling' | 'Stable' | 'Unknown';
  fetched_at: string;
  cache_hit: boolean;
  stale: boolean;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  meta?: ApiMeta;
  error?: {
    code: string;
    message: string;
  };
}
