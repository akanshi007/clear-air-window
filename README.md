# Clear Air Window — Intelligent Outdoor Activity Planner

> **"Don't just tell people how polluted the air is. Help them decide when and where they can find comparatively cleaner air."**

Built for **Winter Hacks 2026** (WeMakeDevs × AWS Builder Center, Dec 17–20, 2026).

## Overview

Clear Air Window analyses hourly air-quality forecasts and weather dispersion conditions to rank **comparatively cleaner upcoming time windows** (1h, 2h, or 3h) for outdoor activities such as walking, running, cycling, or commuting—particularly tailored for Indian cities.

## Key Features (MVP)

1. **Best Time Window Recommendation Engine:** Evaluates upcoming 24-hour forecast slots, excludes incomplete hours, ranks windows by lowest predicted PM2.5 (tie-breaking on PM10), diversifies top-3 picks across the day, and explains each choice relative to the 24h average.
2. **Smart Location Detection:** Optional browser GPS (with Nominatim reverse-geocoding) + manual city search via Open-Meteo Geocoding + quick saved locations (`Home`, `College`, `Office`) in `localStorage`.
3. **Current Air Quality Dashboard:** Displays US AQI (Open-Meteo Model + EPA category badges), PM2.5, PM10, CO, NO2, SO2, O3, weather context (temperature, humidity, wind speed), timestamps, and cache freshness.
4. **24-Hour Interactive Forecast:** Recharts interactive area charts for PM2.5, PM10, and US AQI with hourly breakdown cards and trend indicators.
5. **Explore Map & Multi-City Comparison:** Leaflet + OpenStreetMap view comparing Indian cities side-by-side, with optional CPCB station overlay when `DATA_GOV_API_KEY` is configured.

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Recharts, Leaflet, Lucide Icons (hosted on **AWS Amplify**)
- **Backend:** Node.js 20 + TypeScript AWS Lambda functions + local Express dev adapter (`backend/dev-server/`)
- **API & Caching:** **AWS API Gateway (HTTP API)** + **Amazon DynamoDB** (`AirQualityCache` with TTL) + **Amazon CloudWatch**
- **Infrastructure as Code:** AWS SAM (`infrastructure/template.yaml`)
- **External Data Sources:** Open-Meteo Air Quality API, Open-Meteo Weather API, Open-Meteo Geocoding API, OpenStreetMap Nominatim, optional CPCB (`data.gov.in`)

## Quick Start (Local MERN-Style Development)

1. **Install dependencies:**
   ```bash
   npm --prefix backend install
   npm --prefix frontend install
   ```
2. **Start local backend (runs the exact Lambda handlers on `http://localhost:3001` with in-memory TTL cache):**
   ```bash
   npm run dev:backend
   ```
3. **Start frontend (`http://localhost:5173`, proxied to `:3001`):**
   ```bash
   npm run dev:frontend
   ```
4. **Run backend tests & builds:**
   ```bash
   npm test --prefix backend
   npm run build:backend
   npm run build:frontend
   ```

## AWS Deployment

See [docs/setup-guide.md](docs/setup-guide.md) and [infrastructure/template.yaml](infrastructure/template.yaml) for AWS SAM + AWS Amplify deployment instructions.

## Scientific & Health Disclaimers

- **AQI Methodology:** Displays `US AQI` directly from Open-Meteo (`us_aqi`); India's official National AQI is never approximated from PM2.5 alone.
- **Model vs. Station Data:** Open-Meteo model forecasts and CPCB station observations are always labelled separately.
- **Relative Recommendations:** Window rankings indicate *comparatively better forecast periods*, not a guarantee of medically safe outdoor air.

## License

MIT License
