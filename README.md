# Clear Air Window — Intelligent Outdoor Activity Planner

> **"Don't just tell people how polluted the air is. Help them decide when and where they can find comparatively cleaner air."**

Built for **Winter Hacks 2026** (WeMakeDevs × AWS Builder Center, Dec 17–20, 2026).

## Overview

Clear Air Window analyses hourly air-quality forecasts, 7-day historical model estimates, and weather dispersion conditions to rank **comparatively cleaner upcoming time windows** (1h, 2h, or 3h) for outdoor activities such as walking, running, cycling, or commuting—tailored for Indian cities, towns, and villages.

## Key Features

1. **Best Time Window Recommendation Engine:** Evaluates upcoming 24-hour forecast slots, excludes incomplete hours, ranks windows by lowest predicted PM2.5 (tie-breaking on PM10), diversifies top-3 picks across the day, and explains each choice relative to the 24h average.
2. **AI-Powered Pollution Assistant (Amazon Bedrock):** Answers natural-language air-quality questions grounded strictly on live JSON readings, recommendations, and trend analysis (with deterministic grounded fallback).
3. **Smart Location Detection & Preferences Sync:** Optional browser GPS (Nominatim reverse-geocoding), Country → State → City → Town/Village search via Open-Meteo Geocoding, and saved locations (`Home`, `College`, `Office`) synced via `/api/preferences` (DynamoDB + `localStorage`).
4. **Current Air Quality Dashboard & SNS Alerts:** Displays US AQI (Open-Meteo Model + EPA category badges), PM2.5, PM10, CO, NO2, SO2, O3, weather context, and configurable threshold alert rules backed by **Amazon DynamoDB** + **Amazon SNS**.
5. **24-Hour Forecast & 7-Day Historical Trends:** Recharts interactive area charts for PM2.5, PM10, and US AQI, statistical spike detection, and a separate 7-day historical bar chart (`Historical Model Estimate`).
6. **Explore Map & Multi-City Comparison:** Leaflet + OpenStreetMap view comparing nearby state localities or major Indian metros (`Kolkata`, `Delhi`, `Mumbai`, `Bengaluru`) side-by-side, with optional CPCB station overlay (`DATA_GOV_API_KEY`).

## Tech Stack & AWS Integrations

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Recharts, Leaflet, Lucide Icons (deployed via **GitHub Pages** CI/CD in `.github/workflows/ci-and-pages.yml` or AWS Amplify)
- **Backend:** Node.js 20 + TypeScript AWS Lambda handlers (`11` functions) + Express dev adapter (`backend/dev-server/`)
- **AWS SDK & Infrastructure (`infrastructure/template.yaml`):**
  - **Amazon DynamoDB:** `AirQualityCache` (TTL), `UserPreferences`, and `Alerts` tables (`@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`)
  - **Amazon SNS:** Threshold alert subscriptions and notifications (`@aws-sdk/client-sns`)
  - **Amazon Bedrock:** Grounded AI assistant via `ConverseCommand` (`@aws-sdk/client-bedrock-runtime`)
  - **Amazon EventBridge:** `rate(30 minutes)` scheduled cache warm & alert evaluator (`scheduled-refresh`)
  - **Amazon CloudWatch:** Structured JSON logs, custom operational metrics (`@aws-sdk/client-cloudwatch`), and API Gateway 5XX alarm
  - **AWS API Gateway (HTTP API) & AWS SAM:** Full serverless infrastructure definition
- **External Data Sources:** Open-Meteo Air Quality API, Open-Meteo Weather API, Open-Meteo Geocoding API, OpenStreetMap Nominatim, optional CPCB (`data.gov.in`)

## Quick Start (Local Development)

1. **Install dependencies:**
   ```powershell
   npm --prefix backend install
   npm --prefix frontend install
   ```
2. **Start local backend (`http://localhost:3001`):**
   ```powershell
   npm run dev:backend
   ```
3. **Start frontend (`http://localhost:5173`, proxied to `:3001`):**
   ```powershell
   npm run dev:frontend
   ```
4. **Run tests, typechecks & builds:**
   ```powershell
   npm run test:backend
   npm run typecheck
   npm run build:backend
   npm run build:frontend
   ```

## GitHub Deployment

See [docs/setup-guide.md](docs/setup-guide.md), [docs/architecture.md](docs/architecture.md), and [.github/workflows/ci-and-pages.yml](.github/workflows/ci-and-pages.yml) for GitHub Pages CI/CD and AWS SDK configuration.

## Scientific & Health Disclaimers

- **AQI Methodology:** Displays `US AQI` directly from Open-Meteo (`us_aqi`); India's official National AQI is never approximated from PM2.5 alone.
- **Model vs. Station Data:** Open-Meteo model forecasts, historical model estimates, and CPCB station observations are always labelled separately.
- **Relative Recommendations:** Window rankings indicate *comparatively better forecast periods*, not a guarantee of medically safe outdoor air.

## License

MIT License
