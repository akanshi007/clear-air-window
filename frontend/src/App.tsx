import { useEffect, useState } from 'react';
import { AtmosphericBackdrop } from './components/AtmosphericBackdrop';
import { AwsStatusBar } from './components/AwsStatusBar';
import { LocationSearch } from './components/LocationSearch';
import { Navbar, type ScreenTab } from './components/Navbar';
import { ErrorBanner, LoadingSkeleton } from './components/StatusStates';
import { useAirQualityData } from './hooks/useAirQualityData';
import { useSavedLocations } from './hooks/useSavedLocations';
import { BestWindowPage } from './pages/BestWindowPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExploreMapPage } from './pages/ExploreMapPage';
import { ForecastPage } from './pages/ForecastPage';
import type { LocationPoint } from './types/api';
import { formatTimestampReadable } from './utils/formatters';

const DEFAULT_LOCATION: LocationPoint = {
  name: 'Kolkata',
  admin1: 'West Bengal',
  country: 'India',
  lat: 22.5726,
  lon: 88.3639,
};

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('clear_air_window_theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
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
  const [activeTab, setActiveTab] = useState<ScreenTab>('best-window');
  const [duration, setDuration] = useState<1 | 2 | 3>(2);

  const { airQuality, forecast, recommendations, meta, loading, error, refresh } =
    useAirQualityData(selectedLocation, duration);

  return (
    <div className="relative flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <AtmosphericBackdrop
        lat={selectedLocation.lat}
        lon={selectedLocation.lon}
        windSpeed={airQuality?.weather.wind_speed_10m ?? null}
        windDirection={airQuality?.weather.wind_direction_10m ?? null}
        aqiLevel={airQuality?.current.us_aqi_category.level ?? 'unknown'}
        activeTab={activeTab}
        theme={theme}
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          location={selectedLocation}
          loading={loading}
          onRefresh={refresh}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <LocationSearch
            currentLocation={selectedLocation}
            savedLocations={savedLocations}
            onSelectLocation={setSelectedLocation}
            onSaveLocation={saveLocation}
            onRemoveSaved={removeLocation}
          />

          {loading && <LoadingSkeleton />}

          {!loading && error && <ErrorBanner message={error} onRetry={refresh} />}

          {!loading && !error && (
            <>
              {activeTab === 'best-window' && (
                <BestWindowPage
                  location={selectedLocation}
                  data={recommendations}
                  meta={meta}
                  duration={duration}
                  onDurationChange={setDuration}
                  onViewForecast={() => setActiveTab('forecast')}
                />
              )}

              {activeTab === 'dashboard' && (
                <DashboardPage
                  data={airQuality}
                  theme={theme}
                  onOpenBestWindow={() => setActiveTab('best-window')}
                />
              )}

              {activeTab === 'forecast' && (
                <ForecastPage location={selectedLocation} data={forecast} theme={theme} />
              )}

              {activeTab === 'map' && (
                <ExploreMapPage
                  currentLocation={selectedLocation}
                  savedLocations={savedLocations}
                  cpcbStations={airQuality?.cpcb_stations ?? []}
                  theme={theme}
                  onSelectLocation={(loc) => {
                    setSelectedLocation(loc);
                    setActiveTab('best-window');
                  }}
                />
              )}
            </>
          )}
        </main>

        <footer className="border-t border-[var(--border-subtle)]">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-[var(--text-secondary)] sm:px-6 lg:px-8">
            <span>Clear Air Window · Outdoor Activity Air Planner</span>
            {meta && (
              <span>
                {meta.source} · {meta.aqi_methodology || 'US EPA AQI'} · Updated{' '}
                {formatTimestampReadable(meta.fetched_at)} ({meta.stale ? 'Stale' : meta.cache_hit ? 'Cached' : 'Live'})
              </span>
            )}
          </div>
          <AwsStatusBar />
        </footer>
      </div>
    </div>
  );
}

export default App;
