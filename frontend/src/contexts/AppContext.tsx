import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAirQualityData } from '../hooks/useAirQualityData';
import { useSavedLocations } from '../hooks/useSavedLocations';
import {
  evaluateUserAlerts,
  fetchPreferences,
  savePreferences,
} from '../services/apiClient';
import type {
  AirQualityResponseData,
  AlertEvaluationItem,
  ApiMeta,
  ForecastResponseData,
  LocationPoint,
  RecommendationsResponseData,
  SavedLocation,
  UserProfile,
} from '../types/api';
import type { AppTheme } from '../utils/aqiLabels';

const PROFILE_STORAGE_KEY = 'clear_air_window_profile_v1';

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
  userProfile: UserProfile | null;
  loginModalOpen: boolean;
  setLoginModalOpen: (open: boolean) => void;
  saveUserProfile: (profile: UserProfile) => Promise<void>;
  signOutProfile: () => Promise<void>;
  alertEvaluations: AlertEvaluationItem[];
  visibleAlertEvaluations: AlertEvaluationItem[];
  setAlertEvaluations: (items: AlertEvaluationItem[]) => void;
  dismissAlertEvaluation: (alertId: string) => void;
  refreshAlerts: () => Promise<AlertEvaluationItem[]>;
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
      if (saved === 'light' || saved === 'dark' || saved === 'festive') {
        return saved;
      }
      if (saved === 'winter' || saved === 'christmas') {
        return 'festive';
      }
      return 'light';
    } catch {
      return 'light';
    }
  });

  const [userProfile, setUserProfile] = useState<UserProfile | null>(() => {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as UserProfile) : null;
    } catch {
      return null;
    }
  });

  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [alertEvaluations, setAlertEvaluations] = useState<AlertEvaluationItem[]>([]);
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);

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

  // Sync user profile from backend /api/preferences if present
  useEffect(() => {
    let active = true;
    void fetchPreferences('default-user')
      .then((res) => {
        if (!active) return;
        if (res.preferences.profile) {
          setUserProfile(res.preferences.profile);
          try {
            localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(res.preferences.profile));
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {
        // ignore startup sync error
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshAlerts = useCallback(async () => {
    try {
      const res = await evaluateUserAlerts('default-user');
      setAlertEvaluations(res.evaluations);
      return res.evaluations;
    } catch {
      return [];
    }
  }, []);

  useEffect(() => {
    if (!loading && airQuality) {
      void refreshAlerts();
    }
  }, [loading, airQuality, refreshAlerts]);

  const saveUserProfile = useCallback(
    async (profile: UserProfile) => {
      setUserProfile(profile);
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
      } catch {
        // ignore
      }
      await savePreferences({
        user_id: 'default-user',
        profile,
        preferred_location: selectedLocation,
        activity_duration: duration,
        saved_locations: savedLocations,
      });
    },
    [selectedLocation, duration, savedLocations]
  );

  const signOutProfile = useCallback(async () => {
    setUserProfile(null);
    try {
      localStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // ignore
    }
    try {
      await savePreferences({
        user_id: 'default-user',
        profile: null,
        preferred_location: selectedLocation,
        activity_duration: duration,
        saved_locations: savedLocations,
      });
    } catch {
      // ignore offline
    }
  }, [selectedLocation, duration, savedLocations]);

  const dismissAlertEvaluation = useCallback((alertId: string) => {
    setDismissedAlertIds((prev) => (prev.includes(alertId) ? prev : [...prev, alertId]));
  }, []);

  const handleSetAlertEvaluations = useCallback((items: AlertEvaluationItem[]) => {
    setAlertEvaluations(items);
    setDismissedAlertIds([]);
  }, []);

  const visibleAlertEvaluations = useMemo(
    () => alertEvaluations.filter((item) => !dismissedAlertIds.includes(item.alert_id)),
    [alertEvaluations, dismissedAlertIds]
  );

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
        userProfile,
        loginModalOpen,
        setLoginModalOpen,
        saveUserProfile,
        signOutProfile,
        alertEvaluations,
        visibleAlertEvaluations,
        setAlertEvaluations: handleSetAlertEvaluations,
        dismissAlertEvaluation,
        refreshAlerts,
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
