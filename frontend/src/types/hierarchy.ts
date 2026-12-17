import type { LocationPoint } from './api';

export interface IndiaStateEntry {
  state: string;
  code: string;
  center: { lat: number; lon: number };
  places: LocationPoint[];
}

export interface IndiaHierarchyResponse {
  countries: Array<{ code: string; name: string }>;
  states: IndiaStateEntry[];
}
