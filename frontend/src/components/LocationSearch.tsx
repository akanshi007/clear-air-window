import { useEffect, useId, useState } from 'react';
import { Bookmark, MapPin, Navigation, Search, X } from 'lucide-react';
import { reverseLookupLocation, searchCities } from '../services/apiClient';
import type { LocationPoint, SavedLocation } from '../types/api';

interface LocationSearchProps {
  currentLocation: LocationPoint;
  savedLocations: SavedLocation[];
  onSelectLocation: (loc: LocationPoint) => void;
  onSaveLocation: (loc: LocationPoint, tag: SavedLocation['tag']) => void;
  onRemoveSaved: (id: string) => void;
}

export function LocationSearch({
  currentLocation,
  savedLocations,
  onSelectLocation,
  onSaveLocation,
  onRemoveSaved,
}: LocationSearchProps) {
  const inputId = useId();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationPoint[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const items = await searchCities(trimmed, undefined, 'IN');
        setResults(items);
      } catch (err) {
        setSearchError(err instanceof Error ? err.message : 'Could not search cities');
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [query]);

  function handleUseMyLocation() {
    if (!('geolocation' in navigator)) {
      setGeoMessage('Location access is not available in this browser.');
      return;
    }

    setGeoLoading(true);
    setGeoMessage(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        try {
          const resolved = await reverseLookupLocation(lat, lon);
          onSelectLocation(resolved);
          setGeoMessage(`Showing air quality for ${resolved.name}`);
        } catch {
          onSelectLocation({
            name: `Location (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
            country: 'India',
            lat,
            lon,
          });
        } finally {
          setGeoLoading(false);
        }
      },
      (err) => {
        setGeoLoading(false);
        setGeoMessage(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was denied. You can search for your city instead.'
            : 'Could not detect GPS location. Please search your city manually.'
        );
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  const isAlreadySaved = savedLocations.some(
    (loc) =>
      loc.lat.toFixed(2) === currentLocation.lat.toFixed(2) &&
      loc.lon.toFixed(2) === currentLocation.lon.toFixed(2)
  );

  return (
    <section
      aria-label="Choose city"
      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <label htmlFor={inputId} className="sr-only">
            Search city or town
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any city, town, or area in India..."
            className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] pl-9 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setResults([]);
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          {(searching || searchError || results.length > 0 || query.trim().length >= 2) && (
            <div className="absolute left-0 right-0 z-20 mt-1.5 max-h-60 overflow-y-auto rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-lg">
              {searching && (
                <div className="px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                  Searching...
                </div>
              )}
              {searchError && (
                <div className="px-3.5 py-2.5 text-xs text-[var(--high-text)]">{searchError}</div>
              )}
              {!searching && !searchError && results.length === 0 && query.trim().length >= 2 && (
                <div className="px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                  No places found for &ldquo;{query}&rdquo;.
                </div>
              )}
              {results.map((item) => (
                <button
                  key={`${item.name}-${item.lat}-${item.lon}`}
                  type="button"
                  onClick={() => {
                    onSelectLocation(item);
                    setQuery('');
                    setResults([]);
                  }}
                  className="flex w-full items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-2.5 text-left text-sm last:border-b-0 hover:bg-[var(--accent-soft)]"
                >
                  <div>
                    <span className="font-medium text-[var(--text-primary)]">{item.name}</span>
                    {item.admin1 && (
                      <span className="ml-2 text-xs text-[var(--text-secondary)]">
                        {item.admin1}
                      </span>
                    )}
                  </div>
                  <MapPin className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={geoLoading}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-3.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] disabled:opacity-50"
          >
            <Navigation className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            {geoLoading ? 'Finding...' : 'Use my location'}
          </button>

          {!isAlreadySaved && (
            <button
              type="button"
              onClick={() => onSaveLocation(currentLocation, 'Favourite')}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 text-xs font-medium text-[var(--accent)] hover:opacity-90"
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              Save {currentLocation.name}
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {savedLocations.map((loc) => {
          const isSelected =
            loc.lat.toFixed(2) === currentLocation.lat.toFixed(2) &&
            loc.lon.toFixed(2) === currentLocation.lon.toFixed(2);
          return (
            <div
              key={loc.id}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs transition ${
                isSelected
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectLocation(loc)}
                className="py-0.5"
              >
                {loc.name}
              </button>
              {savedLocations.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveSaved(loc.id)}
                  aria-label={`Remove ${loc.name} from saved cities`}
                  className="ml-0.5 rounded-full p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {geoMessage && (
        <p className="mt-2 text-xs text-[var(--text-secondary)]" role="status">
          {geoMessage}
        </p>
      )}
    </section>
  );
}
