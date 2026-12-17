# API Documentation

All endpoints return a standard JSON envelope:
- **Success:** `{ "success": true, "data": { ... }, "meta": { "source": "...", "data_type": "...", "fetched_at": "...", "cache_hit": boolean, "stale": boolean } }`
- **Error:** `{ "success": false, "error": { "code": "...", "message": "..." } }`

## Endpoints

| Method | Path | Query Params | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | — | Local dev health check & cache mode |
| `GET` | `/api/air-quality` | `lat`, `lon`, `name?`, `includeStations?` | Current pollutants, US AQI category, weather snapshot, optional CPCB stations |
| `GET` | `/api/forecast` | `lat`, `lon`, `hours=24`, `name?` | Next 24 upcoming hours + trend (`Rising`/`Falling`/`Stable`) |
| `GET` | `/api/recommendations` | `lat`, `lon`, `duration=2`, `name?` | Top-3 ranked cleaner time windows (`duration` in `{1, 2, 3}`) |
| `GET` | `/api/locations/search` | `q` or (`lat`, `lon`) | City search (Open-Meteo Geocoding) or reverse-geocoding (Nominatim) |
| `GET` | `/api/locations/compare` | `locations?` (`Name\|lat,lon;...`) | Multi-city comparison (defaults to Kolkata, Delhi, Mumbai, Bengaluru) |
