import { useCallback, useEffect, useState } from 'react';
import {
  fetchAirQuality,
  fetchForecast,
  fetchRecommendations,
} from '../services/apiClient';
import type {
  AirQualityResponseData,
  ApiMeta,
  ForecastResponseData,
  LocationPoint,
  RecommendationsResponseData,
} from '../types/api';

interface AirQualityState {
  airQuality: AirQualityResponseData | null;
  forecast: ForecastResponseData | null;
  recommendations: RecommendationsResponseData | null;
  meta: ApiMeta | null;
  loading: boolean;
  recLoading: boolean;
  error: string | null;
}

export function useAirQualityData(location: LocationPoint, duration: 1 | 2 | 3) {
  const [state, setState] = useState<AirQualityState>({
    airQuality: null,
    forecast: null,
    recommendations: null,
    meta: null,
    loading: true,
    recLoading: false,
    error: null,
  });

  const loadAll = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const [aqRes, fcRes, recRes] = await Promise.all([
        fetchAirQuality(location.lat, location.lon, location.name, true),
        fetchForecast(location.lat, location.lon, location.name, 24),
        fetchRecommendations(location.lat, location.lon, location.name, duration),
      ]);

      setState({
        airQuality: aqRes.data,
        forecast: fcRes.data,
        recommendations: recRes.data,
        meta: recRes.meta || aqRes.meta,
        loading: false,
        recLoading: false,
        error: null,
      });
    } catch (err) {
      setState((prev) => ({
        ...prev,
        loading: false,
        recLoading: false,
        error: err instanceof Error ? err.message : 'Failed to fetch air-quality data.',
      }));
    }
  }, [location.lat, location.lon, location.name, duration]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  return {
    ...state,
    refresh: loadAll,
  };
}
