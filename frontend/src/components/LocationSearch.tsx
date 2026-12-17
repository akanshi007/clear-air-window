import { useEffect, useMemo, useState } from 'react';
import { Bookmark, ChevronDown, ChevronUp, MapPin, Navigation, Search, X } from 'lucide-react';
import {
  fetchIndiaHierarchy,
  reverseLookupLocation,
  searchCities,
} from '../services/apiClient';
import type { LocationPoint, SavedLocation } from '../types/api';
import type { IndiaStateEntry } from '../types/hierarchy';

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
  const [expanded, setExpanded] = useState(false);
  const [statesList, setStatesList] = useState<IndiaStateEntry[]>([]);
  const [selectedCountry] = useState<'IN'>('IN');
  const [selectedState, setSelectedState] = useState<string>('West Bengal');

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationPoint[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [saveTag, setSaveTag] = useState<SavedLocation['tag']>('Home');

  useEffect(() => {
    let active = true;
    fetchIndiaHierarchy()
      .then((res) => {
        if (!active) return;
        setStatesList(res.states);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!currentLocation.admin1 || statesList.length === 0) return;
    const match = statesList.find((s) =>
      currentLocation.admin1?.toLowerCase().includes(s.state.toLowerCase())
    );
    if (match) setSelectedState(match.state);
  }, [currentLocation.admin1, statesList]);

  const activeStateEntry = useMemo(
    () => statesList.find((s) => s.state === selectedState) ?? statesList[0],
    [statesList, selectedState]
  );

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
        const items = await searchCities(trimmed, selectedState, selectedCountry);
        setResults(items);
      } catch (err) {
        setSearchError(err instanceof Error ? err.message : 'Location lookup failed');
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [query, selectedState, selectedCountry]);

  function handleStateChange(newStateName: string) {
    setSelectedState(newStateName);
    setQuery('');
    setResults([]);
    const found = statesList.find((s) => s.state === newStateName);
    if (found && found.places.length > 0) {
      onSelectLocation(found.places[0]);
    }
  }

  function handleCityDropdownChange(cityName: string) {
    const place = activeStateEntry?.places.find((p) => p.name === cityName);
    if (place) {
      onSelectLocation(place);
      setExpanded(false);
    }
  }

  function handleUseMyLocation() {
    if (!('geolocation' in navigator)) {
      setGeoMessage('Browser geolocation unavailable. Use Change Location to pick manually.');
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
          setGeoMessage(`Detected: ${resolved.name}`);
          setExpanded(false);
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
            ? 'Location permission declined — use Change Location to pick your area.'
            : 'Could not read GPS — select your area manually.'
        );
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  const matchedPresetCity =
    activeStateEntry?.places.find((p) => p.name === currentLocation.name)?.name ?? '';

  return (
    <section
      aria-label="Location selection"
      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5"
    >
      {/* Compact Always-Visible Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <MapPin className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <div className="flex flex-wrap items-baseline gap-1.5 text-sm">
            <span className="text-[var(--text-secondary)]">
              {currentLocation.country || 'India'}
            </span>
            <span className="text-[var(--text-muted)]">/</span>
            <span className="text-[var(--text-secondary)]">
              {currentLocation.admin1 || selectedState}
            </span>
            <span className="text-[var(--text-muted)]">/</span>
            <strong className="font-semibold text-[var(--text-primary)]">
              {currentLocation.name}
            </strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={geoLoading}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] disabled:opacity-50"
          >
            <Navigation className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            {geoLoading ? 'Detecting...' : 'Detect GPS'}
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 text-xs font-semibold text-[var(--accent)] hover:opacity-90"
          >
            <span>Change Location</span>
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {geoMessage && (
        <p className="mt-2 text-xs text-[var(--text-secondary)]" role="status">
          {geoMessage}
        </p>
      )}

      {/* Expandable Country -> State -> City/District -> Town/Village Panel */}
      {expanded && (
        <div className="mt-4 space-y-4 border-t border-[var(--border-subtle)] pt-4">
          <div className="grid items-end gap-4 md:grid-cols-12">
            <div className="md:col-span-2">
              <label
                htmlFor="country-select"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
              >
                Country
              </label>
              <select
                id="country-select"
                value={selectedCountry}
                disabled
                className="h-10 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-3 text-sm font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="IN">India</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="state-select"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
              >
                State / UT
              </label>
              <select
                id="state-select"
                value={selectedState}
                onChange={(e) => handleStateChange(e.target.value)}
                className="h-10 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                {statesList.length === 0 ? (
                  <option value="West Bengal">West Bengal</option>
                ) : (
                  statesList.map((st) => (
                    <option key={st.code} value={st.state}>
                      {st.state}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="city-select"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
              >
                City / District
              </label>
              <select
                id="city-select"
                value={matchedPresetCity}
                onChange={(e) => handleCityDropdownChange(e.target.value)}
                className="h-10 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                {!matchedPresetCity && <option value="">{currentLocation.name} (Custom)</option>}
                {(activeStateEntry?.places ?? []).map((place) => (
                  <option key={`${place.name}-${place.lat}`} value={place.name}>
                    {place.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative md:col-span-4">
              <label
                htmlFor="village-search-input"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
              >
                District / Town / Village
              </label>
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--text-muted)]" />
                <input
                  id="village-search-input"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search town or village in ${selectedState}...`}
                  className="h-10 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] pl-9 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setResults([]);
                    }}
                    aria-label="Clear locality search"
                    className="absolute right-2.5 rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {(searching || searchError || results.length > 0 || query.trim().length >= 2) && (
                <div className="absolute left-0 right-0 z-20 mt-1.5 max-h-60 overflow-y-auto rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-lg">
                  {searching && (
                    <div className="px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                      Searching districts, towns &amp; villages in {selectedState}...
                    </div>
                  )}
                  {searchError && (
                    <div className="px-3.5 py-2.5 text-xs text-rose-400">{searchError}</div>
                  )}
                  {!searching && !searchError && results.length === 0 && query.trim().length >= 2 && (
                    <div className="px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                      No town or village matched &ldquo;{query}&rdquo;.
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
                        setExpanded(false);
                      }}
                      className="flex w-full items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-2.5 text-left text-sm last:border-b-0 hover:bg-[var(--accent-soft)]"
                    >
                      <div>
                        <span className="font-medium text-[var(--text-primary)]">{item.name}</span>
                        <span className="ml-2 text-xs text-[var(--text-secondary)]">
                          {[item.admin1, item.country].filter(Boolean).join(', ')}
                        </span>
                      </div>
                      <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
                        {item.lat.toFixed(2)}, {item.lon.toFixed(2)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[var(--text-secondary)]">Saved:</span>
              {savedLocations.map((loc) => {
                const isSelected =
                  loc.lat.toFixed(2) === currentLocation.lat.toFixed(2) &&
                  loc.lon.toFixed(2) === currentLocation.lon.toFixed(2);
                return (
                  <div
                    key={loc.id}
                    className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs ${
                      isSelected
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] font-medium text-[var(--accent)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectLocation(loc);
                        setExpanded(false);
                      }}
                      className="inline-flex items-center gap-1"
                    >
                      <span>{loc.name}</span>
                      <span className="text-[10px] opacity-75">({loc.tag})</span>
                    </button>
                    {savedLocations.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveSaved(loc.id)}
                        aria-label={`Remove ${loc.name}`}
                        className="ml-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="inline-flex h-8 items-center overflow-hidden rounded border border-[var(--border-strong)] bg-[var(--bg-surface-alt)]">
              <select
                aria-label="Save location category"
                value={saveTag}
                onChange={(e) => setSaveTag(e.target.value as SavedLocation['tag'])}
                className="h-full bg-transparent px-2.5 text-xs text-[var(--text-primary)] focus:outline-none"
              >
                <option value="Home">Home</option>
                <option value="College">College</option>
                <option value="Office">Office</option>
                <option value="Favourite">Favourite</option>
              </select>
              <button
                type="button"
                onClick={() => onSaveLocation(currentLocation, saveTag)}
                className="inline-flex h-full items-center gap-1.5 border-l border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)]"
              >
                <Bookmark className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                Save Current
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
