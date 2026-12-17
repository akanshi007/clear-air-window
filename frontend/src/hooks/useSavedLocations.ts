import { useEffect, useState } from 'react';
import type { LocationPoint, SavedLocation } from '../types/api';

const STORAGE_KEY = 'clear_air_window_saved_locations_v1';

const DEFAULT_SAVED: SavedLocation[] = [
  { id: 'kolkata-default', name: 'Kolkata', admin1: 'West Bengal', country: 'India', lat: 22.5726, lon: 88.3639, tag: 'Home' },
  { id: 'delhi-default', name: 'New Delhi', admin1: 'Delhi', country: 'India', lat: 28.6139, lon: 77.209, tag: 'Favourite' },
  { id: 'mumbai-default', name: 'Mumbai', admin1: 'Maharashtra', country: 'India', lat: 19.076, lon: 72.8777, tag: 'Favourite' },
  { id: 'bengaluru-default', name: 'Bengaluru', admin1: 'Karnataka', country: 'India', lat: 12.9716, lon: 77.5946, tag: 'Office' },
];

export function useSavedLocations() {
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_SAVED;
      const parsed = JSON.parse(raw) as SavedLocation[];
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_SAVED;
    } catch {
      return DEFAULT_SAVED;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedLocations));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedLocations]);

  function saveLocation(loc: LocationPoint, tag: SavedLocation['tag'] = 'Favourite') {
    const id = `${loc.lat.toFixed(2)}_${loc.lon.toFixed(2)}`;
    setSavedLocations((prev) => {
      const existing = prev.find((item) => item.id === id);
      if (existing) {
        return prev.map((item) => (item.id === id ? { ...item, ...loc, tag } : item));
      }
      return [{ ...loc, id, tag }, ...prev].slice(0, 8);
    });
  }

  function removeLocation(id: string) {
    setSavedLocations((prev) => prev.filter((item) => item.id !== id));
  }

  return { savedLocations, saveLocation, removeLocation };
}
