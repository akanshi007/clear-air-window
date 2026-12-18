# API Documentation

All endpoints return a standard JSON envelope:
- **Success:** `{ "success": true, "data": { ... }, "meta": { "source": "...", "data_type": "...", "fetched_at": "...", "cache_hit": boolean, "stale": boolean } }`
- **Error:** `{ "success": false, "error": { "code": "...", "message": "..." } }`

## Endpoints

| Method | Path | Query / Body | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | — | Health check and live AWS integration status (`DynamoDB`, `SNS`, `Bedrock`, `CloudWatch`, `EventBridge`) |
| `GET` | `/api/air-quality` | `lat`, `lon`, `name?`, `includeStations?` | Current pollutants, US AQI category, weather snapshot, optional CPCB stations |
| `GET` | `/api/forecast` | `lat`, `lon`, `hours=24`, `name?` | Next 24 upcoming hours + trend + statistical spike analysis |
| `GET` | `/api/history` | `lat`, `lon`, `days=7`, `name?` | Past 1–14 day historical model averages and comparison note |
| `GET` | `/api/recommendations` | `lat`, `lon`, `duration=2`, `name?` | Top-3 ranked cleaner time windows (`duration` in `{1, 2, 3}`) |
| `GET` | `/api/locations/search` | `mode=hierarchy` or `q` or (`lat`, `lon`) | India state/city hierarchy, city/village search, or reverse-geocoding |
| `GET` | `/api/locations/compare` | `locations?` (`Name\|lat,lon;...`) | Multi-city comparison (defaults to Kolkata, Delhi, Mumbai, Bengaluru) |
| `GET` | `/api/preferences` | `user_id?` | Fetch saved locations, activity preset, duration, and PM2.5 threshold from DynamoDB `UserPreferences` |
| `POST` | `/api/preferences` | JSON body | Persist user preferences and saved locations to DynamoDB `UserPreferences` |
| `GET` | `/api/alerts` | `user_id?` | List threshold alert rules from DynamoDB `Alerts` |
| `POST` | `/api/alerts` | JSON body | Create alert rule, subscribe email/SMS via Amazon SNS, and run initial threshold evaluation |
| `POST` | `/api/alerts/evaluate` | `user_id?` | Evaluate active alert rules against live air quality and publish SNS alerts if crossed |
| `DELETE` | `/api/alerts` | `user_id?`, `alert_id` | Remove a configured alert rule |
| `POST` | `/api/assistant` | `{ question, lat, lon, name?, duration? }` | Grounded AI Pollution Assistant via Amazon Bedrock (`ConverseCommand`) with deterministic fallback |
