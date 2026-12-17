import { useEffect, useState } from 'react';
import { AwsStatusBar } from './components/AwsStatusBar';
import { LocationSearch } from './components/LocationSearch';
import { Navbar, type ScreenTab } from './components/Navbar';
import { SnowfallOverlay } from './components/SnowfallOverlay';
import { ErrorBanner, LoadingSkeleton } from './components/StatusStates';
import { useAirQualityData } from './hooks/useAirQualityData';
import { useSavedLocations } from './hooks/useSavedLocations';
import { AiChatPage } from './pages/AiChatPage';
import { BestWindowPage } from './pages/BestWindowPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExploreMapPage } from './pages/ExploreMapPage';
import { ForecastPage } from './pages/ForecastPage';
import type { LocationPoint } from './types/api';
import type { AppTheme } from './utils/aqiLabels';
import { formatTimestampReadable } from './utils/formatters';

const DEFAULT_LOCATION: LocationPoint = {
  name: 'Kolkata',
  admin1: 'West Bengal',
  country: 'India',
  lat: 22.5726,
  lon: 88.3639,
};

export function App() {
  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      const saved = localStorage.getItem('clear_air_window_theme');
      if (saved === 'dark' || saved === 'light' || saved === 'winter' || saved === 'christmas') {
        return saved;
      }
      return 'winter';
    } catch {
      return 'winter';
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
      {(theme === 'winter' || theme === 'christmas') && <SnowfallOverlay variant={theme} />}

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          location={selectedLocation}
          loading={loading}
          onRefresh={refresh}
          theme={theme}
          onThemeChange={setTheme}
        />

        <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-5 sm:px-6">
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
                  onOpenChat={() => setActiveTab('chat')}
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

              {activeTab === 'chat' && (
                <AiChatPage location={selectedLocation} duration={duration} />
              )}
            </>
          )}
        </main>

        <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-[var(--text-secondary)] sm:px-6">
            <span>
              Clear Air Window
              {theme === 'christmas' ? ' · Merry Christmas' : theme === 'winter' ? ' · Winter Edition' : ''} · Open-Meteo Forecast
              {meta ? ` · Updated ${formatTimestampReadable(meta.fetched_at)}` : ''}
            </span>
            <AwsStatusBar />
          </div>
        </footer>
      </div>
    </div>
  );
}

export default App;
