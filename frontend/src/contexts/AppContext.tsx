import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAirQualityData } from '../hooks/useAirQualityData';
import { useSavedLocations } from '../hooks/useSavedLocations';
import type {
  AirQualityResponseData,
  ApiMeta,
  ForecastResponseData,
  LocationPoint,
  RecommendationsResponseData,
  SavedLocation,
} from '../types/api';
import type { AppTheme } from '../utils/aqiLabels';

export const DEFAULT_LOCATION: LocationPoint = {
  name: 'Kolkata',
  admin1: 'West Bengal',
  country: 'India',
  lat: 22.5726,
  lon: 88.3639,
};

interface AppContextValue {
  theme: AppTheme;
  setTheme: (t: AppTheme) => void;
  selectedLocation: LocationPoint;
  setSelectedLocation: (loc: LocationPoint) => void;
  duration: 1 | 2 | 3;
  setDuration: (d: 1 | 2 | 3) => void;
  savedLocations: SavedLocation[];
  saveLocation: (loc: LocationPoint, tag?: SavedLocation['tag']) => void;
  removeLocation: (id: string) => void;
  airQuality: AirQualityResponseData | null;
  forecast: ForecastResponseData | null;
  recommendations: RecommendationsResponseData | null;
  meta: ApiMeta | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      const saved = localStorage.getItem('clear_air_window_theme');
      if (saved === 'light' || saved === 'winter' || saved === 'christmas' || saved === 'dark') {
        return saved;
      }
      return 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('clear_air_window_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const { savedLocations, saveLocation, removeLocation } = useSavedLocations();
  const [selectedLocation, setSelectedLocation] = useState<LocationPoint>(
    savedLocations[0] ?? DEFAULT_LOCATION
  );
  const [duration, setDuration] = useState<1 | 2 | 3>(2);

  const { airQuality, forecast, recommendations, meta, loading, error, refresh } =
    useAirQualityData(selectedLocation, duration);

  return (
    <AppContext.Provider
      value={{
        theme,
        setTheme,
        selectedLocation,
        setSelectedLocation,
        duration,
        setDuration,
        savedLocations,
        saveLocation,
        removeLocation,
        airQuality,
        forecast,
        recommendations,
        meta,
        loading,
        error,
        refresh,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used inside AppProvider');
  return ctx;
}
