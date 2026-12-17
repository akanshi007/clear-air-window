# Architecture — Clear Air Window

## Three-Layer Serverless & GitHub-Ready Design

1. **Presentation Layer (`frontend/`):** React 18 + Vite + TypeScript + Tailwind CSS + Recharts + Leaflet. Deployed cleanly via GitHub Pages (`.github/workflows/ci-and-pages.yml`) or AWS Amplify (`amplify.yml`). Reads `VITE_API_BASE_URL` when connected to a backend/API Gateway, uses Vite's `/api` proxy in local development, and falls back to direct Open-Meteo browser reads in static GitHub Pages mode.
2. **Application Layer (`backend/`):** Eleven single-purpose TypeScript AWS Lambda handlers sharing core domain logic in `backend/shared/`:
   - `get-health`, `get-air-quality`, `get-forecast`, `get-history`, `get-recommendations`, `search-locations`, `compare-locations`, `preferences`, `alerts`, `assistant`, and `scheduled-refresh`.
3. **AWS Services & Data Layer:**
   - **Amazon DynamoDB:** `AirQualityCache` (`location_key` PK rounded to 2 decimals, `timestamp` SK, `expires_at` TTL = 30 min), `UserPreferences` (`user_id` PK), and `Alerts` (`user_id` PK, `alert_id` SK), with automatic in-memory fallback locally.
   - **Amazon SNS:** Email/SMS threshold subscriptions and alert publishing (`ALERTS_SNS_TOPIC_ARN`).
   - **Amazon Bedrock:** Grounded AI Pollution Assistant (`ConverseCommand` via `@aws-sdk/client-bedrock-runtime`) with deterministic grounded fallback when unconfigured.
   - **Amazon EventBridge:** Periodic `rate(30 minutes)` trigger for `scheduled-refresh` to warm `AirQualityCache` and evaluate DynamoDB `Alerts`.
   - **Amazon CloudWatch:** Structured JSON Lambda logs, custom operational metrics (`PutMetricDataCommand`), and API Gateway 5XX alarm.
   - **External APIs:** Open-Meteo Air Quality, Open-Meteo Weather, Open-Meteo Geocoding, OpenStreetMap Nominatim, and optional CPCB (`data.gov.in`).
