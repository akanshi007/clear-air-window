# Architecture — Clear Air Window

## Three-Layer Serverless Design

1. **Presentation Layer (`frontend/`):** React + Vite + TypeScript + Tailwind CSS hosted on AWS Amplify. Reads `VITE_API_BASE_URL` for API Gateway in production or uses Vite's `/api` proxy to `http://localhost:3001` locally.
2. **Application Layer (`backend/`):** Five single-purpose TypeScript AWS Lambda handlers (`get-air-quality`, `get-forecast`, `get-recommendations`, `search-locations`, `compare-locations`) sharing core domain logic in `backend/shared/`.
3. **Data Layer:**
   - **Cache (`AirQualityCache`):** DynamoDB table (`location_key` PK rounded to 2 decimals, `timestamp` SK, `expires_at` TTL = 30 min) via `@aws-sdk/lib-dynamodb`. Automatically uses an in-memory TTL Map when `CACHE_TABLE_NAME` is unset locally.
   - **External APIs:** Open-Meteo Air Quality, Open-Meteo Weather, Open-Meteo Geocoding, OpenStreetMap Nominatim, and optional CPCB (`data.gov.in`).
