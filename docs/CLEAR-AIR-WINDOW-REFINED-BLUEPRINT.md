# CLEAR AIR WINDOW — Refined Project Blueprint, Architecture & Hackathon Roadmap

> **Document Purpose:** This is the updated, execution-ready blueprint for **Clear Air Window** (Winter Hacks 2026: Dec 17–20, 2026), tailored for a **MERN-stack background** on **AWS**.
>
> **How Changes Are Highlighted:** Every addition or modification to the original 33-page PDF blueprint is explicitly tagged with **`[ADDED]`** or **`[UPDATED]`** inline and summarized in the changelog below.

---

## `[ADDED]` Summary of Updates & Additions (vs. Original Blueprint)

| Section | Tag | What Was Added or Updated | Why It Matters |
| :--- | :--- | :--- | :--- |
| **4.1 Feature 1 & 7.4** | `[UPDATED]` | Locked city search to **Open-Meteo Geocoding API** and GPS reverse-geocoding to **OpenStreetMap Nominatim** (with coordinate fallback). | Original PDF said "Geocoding API" without naming a provider; Open-Meteo Geocoding requires no API key. |
| **4.1 Feature 2** | `[UPDATED]` | Standardized MVP AQI display on **US AQI (`us_aqi`)** + EPA categories from Open-Meteo, explicitly labeled as model-based. | Prevents violating the rule against computing Indian National AQI from PM2.5 alone. |
| **4.1 Feature 5 & 7.2** | `[UPDATED]` | Made **Open-Meteo + Leaflet** the guaranteed map baseline and **CPCB (`data.gov.in`)** an optional enrichment layer when `DATA_GOV_API_KEY` is configured. | Prevents hackathon blockers if `data.gov.in` is slow, key-gated, or missing stations. |
| **4.2 Feature 8** | `[UPDATED]` | Stored **Saved Locations** (`Home`, `College`, `Office`) in browser `localStorage` for MVP; deferred DynamoDB `UserPreferences` & Cognito. | Zero login friction for judges and users during the 4-day sprint. |
| **5.2 – 5.5** | `[UPDATED]` | Locked backend runtime to **Node.js 20.x + TypeScript** (via `esbuild`) and added a **MERN-style local Express dev adapter** + **in-memory cache fallback**. | Matches your MERN experience; lets you develop on `localhost` before deploying the exact same handlers to AWS Lambda. |
| **9.1 – 9.5** | `[UPDATED]` | Defined 4 concrete **Recommendation Engine** edge-case rules: upcoming-hours-only filter, strict non-null window completeness, non-overlapping/diverse top-3 selection, and relative `% vs 24h average` explanations. | Prevents recommending past hours, skewed partial-data averages, or 3 nearly identical overlapping slots. |
| **10** | `[UPDATED]` | Normalized DynamoDB `location_key` to **2 decimal places** (e.g. `22.57_88.36`), prefixed sort keys (`BUNDLE#...`), and set **15–30 min TTL**. | Ensures minor GPS jitter still hits cache and bounds external API calls. |
| **11** | `[ADDED]` | Added standardized JSON response/error envelope, query parameter validation rules, and API Gateway CORS configuration. | Prevents frontend/backend integration bugs and Amplify ↔ API Gateway preflight errors. |
| **13** | `[UPDATED]` | Added `backend/dev-server/`, `backend/shared/`, `.env.example`, and `infrastructure/samconfig.toml` to the directory structure. | Supports seamless local MERN-style dev + one-command AWS SAM deployment. |
| **14 & 18** | `[UPDATED]` | Shifted AWS deployment earlier (**Day 2/3** instead of late Day 3) and added Windows AWS CLI / SAM CLI setup notes. | Leaves enough buffer before Dec 20 midnight IST for debugging, testing, and demo recording. |
| **16** | `[ADDED]` | Added concrete unit-test cases for the Recommendation Engine and API validation edge cases. | Verifies correctness of the core differentiating feature before submission. |

---

## 1. PROJECT OVERVIEW

### 1.1 Project Name
**Clear Air Window – Intelligent Outdoor Activity Planner**

### 1.2 Project Concept
Clear Air Window is an intelligent, location-based air-quality monitoring and outdoor activity planning platform.

The application helps users understand current air pollution levels, monitor hourly pollution forecasts, compare nearby locations, and identify comparatively cleaner time windows for outdoor activities.

Instead of simply displaying an Air Quality Index (AQI), the platform analyses available air-quality information and provides actionable recommendations about when and where users can find comparatively better outdoor conditions.

The platform combines real-time or latest available air-quality information, hourly forecasts, location intelligence, data analysis, and cloud computing.

### 1.3 Problem Statement
Air pollution is a major environmental concern, particularly in Indian cities during winter. People frequently go outside for walking, jogging, cycling, exercising, travelling to college or work, outdoor sports, and recreational activities.

Traditional AQI applications primarily display current pollution levels. There are three major problems:
1. People cannot easily understand how pollution levels may change during the next 24 hours.
2. People have difficulty comparing pollution conditions across nearby locations.
3. People lack a simple recommendation system that converts air-quality data into useful decisions.

### 1.4 Proposed Solution
Clear Air Window addresses these problems through five main capabilities:
1. Location-based air-quality monitoring.
2. Hourly air-pollution forecasting.
3. Comparative location analysis.
4. Best Time Window Recommendation Engine.
5. Personalised outdoor activity planning.

### 1.5 Main Value Proposition
> *"Don't just tell people how polluted the air is. Help them decide when and where they can find comparatively cleaner air."*

---

## 2. PROJECT OBJECTIVES
1. Provide location-based air-quality information.
2. Display PM2.5, PM10, and other available pollutant concentrations.
3. Visualise hourly pollution forecasts.
4. Identify comparatively better time windows.
5. Compare air quality across nearby monitoring locations.
6. Provide personalised recommendations based on user preferences.
7. Send alerts when pollution crosses selected thresholds *(post-MVP)*.
8. Build a scalable cloud-based application using AWS.

---

## 3. TARGET USERS
* Students who travel to college.
* People who exercise outdoors, joggers, and cyclists.
* Office commuters.
* Parents planning outdoor activities.
* People who want to monitor environmental conditions and environmental awareness communities.

Initial geographical focus: **Indian cities**.

---

## 4. COMPLETE FEATURE LIST

### 4.1 Priority 1 – Core Features (Mandatory MVP)

#### Feature 1: Smart Location Detection
* **Functionalities:** Request optional browser location permission, obtain latitude/longitude, identify approximate city/area name, allow manual city searching, switch locations, and save frequently used locations.
* **Technical implementation:**
  * Browser Geolocation API (always optional; manual search works without permission).
  * **`[UPDATED]`** **Open-Meteo Geocoding API** (`https://geocoding-api.open-meteo.com/v1/search`) via backend `GET /api/locations/search` for city search (free, zero API key).
  * **`[ADDED]`** **OpenStreetMap Nominatim reverse-geocoding** (with `lat, lon` label fallback) via backend when browser GPS provides raw coordinates.
  * React frontend + AWS Lambda (Node.js/TypeScript) backend.

#### Feature 2: Current Air Quality Dashboard
* **Information to display:** AQI (where appropriately sourced), PM2.5, PM10, Carbon Monoxide (CO), Nitrogen Dioxide (NO2), Sulphur Dioxide (SO2), Ozone (O3).
* **Additional metadata:** Selected location, last updated timestamp, data source, monitoring station info (when available), data freshness indicator.
* **Scientific Guardrail:** Do **not** calculate India's official National AQI (NAQI) using only PM2.5.
* **`[UPDATED]` Implementation Decision:** Display **US AQI (`us_aqi`)** directly from Open-Meteo with EPA category text labels (`Good`, `Moderate`, `Unhealthy for Sensitive Groups`, `Unhealthy`, `Very Unhealthy`, `Hazardous`) and explicitly badge it as **`US AQI · Open-Meteo Model`**.

#### Feature 3: Hourly Air Quality Forecast
* **Functionalities:** Next 24 hours of forecasts, hourly PM2.5, PM10, and available pollutants, pollution trend indicators, and highlighting relatively higher/lower pollution periods.
* **Frontend implementation:** Recharts interactive line charts, hourly forecast cards, responsive chart layouts.

#### Feature 4: Best Time Window Recommendation Engine *(Primary Differentiator)*
* **Functionalities:**
  1. Retrieve hourly pollutant forecasts.
  2. Generate consecutive candidate time windows (user-selectable duration: **1, 2, or 3 hours**).
  3. Calculate average PM2.5 and PM10 for each valid window.
  4. Rank available windows and identify the top three candidates.
  5. Explain why each window was recommended and display forecast confidence/freshness.
* **`[UPDATED]` MVP Refinements:**
  * Evaluate **only upcoming hours** relative to the location's current local time (`timezone=auto`).
  * Exclude any window containing missing/`null` hourly values so incomplete windows are never favored.
  * Apply **diversity filtering** so top-3 recommendations aren't just 1-hour shifts of the same window (prefer non-overlapping windows; fall back to minimal overlap only if fewer than 3 non-overlapping windows exist).
  * Include relative context in the explanation (e.g. *"% lower PM2.5 than the 24-hour forecast average"*) plus weather summary (wind/rain) when available.
* **Mandatory Framing:** Clearly state this is a **comparatively better forecast window**, not a guarantee that the air is medically safe.

#### Feature 5: Nearby Pollution Monitoring Map
* **Technology:** Leaflet + OpenStreetMap + CPCB or suitable data.
* **Rule:** Never invent monitoring stations or readings.
* **`[UPDATED]` Implementation Strategy:**
  * **Guaranteed Baseline Layer:** Plot the user's selected location + compared nearby Indian cities/custom pins using Open-Meteo readings, clearly labeled **`Model Forecast (Open-Meteo)`**.
  * **Optional Station Layer:** If `DATA_GOV_API_KEY` is configured on the backend and `data.gov.in` responds within timeout, overlay live CPCB stations labeled **`Station Observation (CPCB)`** so model forecasts and station observations are never conflated.

---

### 4.2 Priority 2 – Additional Features
* **Feature 6: Multiple City Comparison** — Side-by-side comparison (e.g., Kolkata, Delhi, Mumbai, Bengaluru) showing US AQI, PM2.5, PM10, forecast trend, source, and timestamp via `GET /api/locations/compare`.
* **Feature 7: Weather Integration** — Temperature, humidity, wind speed, wind direction, and precipitation from Open-Meteo Weather API for environmental dispersion context.
* **Feature 8: Saved Locations** — Save `Home`, `College`, `Office`, and favourite cities.
  * **`[UPDATED]`** Implement in browser **`localStorage`** for MVP (instant, zero auth friction); defer DynamoDB `UserPreferences` sync to post-MVP/Priority 3.
* **Feature 9: Pollution Alerts** — Threshold notifications via AWS SNS *(Priority 2/Advanced — build only after MVP is deployed)*.
* **Feature 10: Historical Pollution Trends** — Compare previous observations vs. forecasts stored and labelled separately *(Priority 2/Post-MVP)*.

### 4.3 Priority 3 – Advanced Features *(Build Only After MVP Is Reliable & Deployed)*
* **Feature 11: Personalised Activity Planning** — Walking, running, cycling, outdoor exercise presets mapping to recommended durations (e.g. 1h, 2h, 3h).
* **Feature 12: AI-Powered Pollution Assistant** — Bedrock / LLM API grounded strictly on live application JSON context (must never invent readings or give medical advice).
* **Feature 13: Intelligent Pollution Trend Analysis** — Statistical trend detection (increasing, decreasing, stable, sudden spikes, anomalies).

---

## 5. SYSTEM ARCHITECTURE

### 5.1 Architectural Overview
Three-layer serverless architecture on AWS:
1. **Presentation Layer** – React + Vite + TypeScript frontend (AWS Amplify).
2. **Application Layer** – API Gateway + AWS Lambda (Node.js + TypeScript).
3. **Data Layer** – Open-Meteo APIs (+ optional CPCB) + Amazon DynamoDB.

### 5.2 High-Level Architecture

```text
USER
  |
  v
REACT FRONTEND (Vite + TypeScript + Tailwind + Recharts + Leaflet)
  |-- Location Detection & Search
  |-- Current Air Quality Dashboard + Weather Context
  |-- 24h Forecast Charts
  |-- Best Time Window Recommendations (Primary Screen)
  |-- Explore Map & City Comparison
  |
  +---> [Production / AWS] AWS AMPLIFY ---> API GATEWAY ---> AWS LAMBDA (Node.js 20 + TS)
  |                                                                |
  +---> [Local MERN Dev]   Vite Proxy / Localhost:3001 ----------->| (Same TS Handler Logic)
                                                                   |
                                    +------------------------------+------------------------------+
                                    |                              |                              |
                                    v                              v                              v
                            OPEN-METEO APIs                 DYNAMODB (AWS) /               CPCB API (Optional)
                      (Air Quality, Weather, Geo)        IN-MEMORY CACHE (Local)            & CLOUDWATCH LOGS
```

### 5.3 Frontend Layer
* **Technology:** React, Vite, TypeScript, Tailwind CSS, Recharts, Leaflet (`react-leaflet`), Fetch API / Axios.
* **`[ADDED]` Configuration:** Use `VITE_API_BASE_URL` (via `.env` / Amplify env vars) to point to `http://localhost:3001` locally and the API Gateway URL in production. Never store secret API keys or AWS credentials in frontend code.

### 5.4 Backend Layer
* **Technology:** AWS Lambda, API Gateway.
* **`[UPDATED]` Runtime Choice:** **Node.js 20.x + TypeScript** (compiled/bundled with `esbuild` in AWS SAM). Aligns directly with a MERN skillset and allows sharing TypeScript interfaces between frontend and backend.
* **`[ADDED]` Local MERN-Style Dev Adapter:** Include `backend/dev-server/` (a lightweight Express server on `http://localhost:3001`) that invokes the exact same TypeScript service/handler functions used by AWS Lambda—giving you fast `nodemon`/`tsx` local development without requiring Docker or `sam local` during Day 1–2.
* **`[ADDED]` Validation & Timeouts:** Validate `lat` (`-90..90`), `lon` (`-180..180`), `hours` (`1..48`), and `duration` (`1..3`); enforce `5000ms` upstream API timeouts with graceful stale-cache fallback if Open-Meteo is temporarily slow.

### 5.5 Database / Cache Layer
* **Technology:** Amazon DynamoDB (`AirQualityCache` as the primary MVP table).
* **`[UPDATED]` Repository Abstraction:** Implement a `CacheStore` interface in `backend/shared/cache/`:
  * When `CACHE_TABLE_NAME` is set (AWS Lambda), read/write from **Amazon DynamoDB** using `@aws-sdk/client-dynamodb` + `@aws-sdk/lib-dynamodb`.
  * When running locally without AWS DynamoDB, fall back automatically to an **in-memory TTL Map** so local development works out of the box.

---

## 6. AWS SERVICES AND THEIR RESPONSIBILITIES

| AWS Service | Purpose | Priority | `[UPDATED]` Hackathon Notes |
| :--- | :--- | :--- | :--- |
| **AWS Amplify** | Frontend hosting (CI/CD from GitHub) | **Mandatory** | Connect GitHub repo, set `VITE_API_BASE_URL` env var. |
| **API Gateway** | HTTP API routing & throttling | **Mandatory** | Configure CORS for localhost + Amplify domain. |
| **AWS Lambda** | Serverless Node.js/TS handlers | **Mandatory** | Managed via AWS SAM (`infrastructure/template.yaml`). |
| **DynamoDB** | `AirQualityCache` with TTL | **Recommended (MVP)** | Pay-per-request (`PAY_PER_REQUEST`) billing mode (free-tier friendly). |
| **CloudWatch** | Lambda & API Gateway logs/metrics | **Recommended (MVP)** | Automatically wired via SAM; verify structured JSON logs. |
| **EventBridge / SNS / Cognito / S3** | Scheduled refresh / Alerts / Auth / Storage | **Optional / Post-MVP** | Do not spend Day 1–3 MVP time here unless core screens are complete. |

---

## 7. EXTERNAL API INTEGRATION

### 7.1 Open-Meteo Air Quality API
* **Docs:** `https://open-meteo.com/en/docs/air-quality-api`
* **`[UPDATED]` Recommended Parameters:**
  `hourly=pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi,european_aqi`
  `current=pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi,european_aqi`
  `timezone=auto&forecast_days=2`
  *(Requesting 2 forecast days guarantees at least 24 upcoming hours regardless of current time of day.)*

### 7.2 CPCB / Government of India Data *(Optional Enrichment)*
* **Portal:** `https://data.gov.in/catalog/real-time-air-quality-index`
* **Rule:** Model forecasts (Open-Meteo) and station observations (CPCB) must **never** be presented as interchangeable. Always show source, units (`µg/m³` or `mg/m³`), timestamps, and methodology.

### 7.3 Open-Meteo Weather API
* **Docs:** `https://open-meteo.com/en/docs`
* **Parameters:** `current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_direction_10m` and matching `hourly=...` fields to contextualize air-quality windows.

### 7.4 `[ADDED]` Geocoding & Reverse Geocoding
* **City Search:** Open-Meteo Geocoding API (`https://geocoding-api.open-meteo.com/v1/search?name=...&count=8&language=en&format=json`) — prioritize/filter Indian results cleanly while supporting global search.
* **Reverse Geocoding (Browser GPS):** OpenStreetMap Nominatim (`https://nominatim.openstreetmap.org/reverse?lat=...&lon=...&format=json`) with a graceful `"Current Location (lat, lon)"` fallback if rate-limited.

---

## 8. DATA FLOW – HOW THE APPLICATION WORKS

1. User opens Clear Air Window → Frontend requests optional browser geolocation or lets user pick/search a city.
2. Frontend calls API Gateway (or local dev server `localhost:3001`) with `lat` & `lon`.
3. **`[UPDATED]`** Backend normalizes `(lat, lon)` to **2 decimal places** (`location_key = "22.57_88.36"`) and checks `AirQualityCache` (DynamoDB in AWS, in-memory locally) for a non-expired bundle (`expires_at > now`, TTL **15–30 minutes**).
4. On cache miss, Lambda fetches Open-Meteo Air Quality + Open-Meteo Weather in parallel (`Promise.all`), normalizes units/timestamps/AQI labels, and saves the bundle to `AirQualityCache`.
5. Recommendation Engine computes ranked upcoming windows from the normalized hourly forecast.
6. Lambda returns structured JSON (`data` + `meta` freshness/source) → React updates Dashboard, Charts, Recommendations, and Map.

---

## 9. RECOMMENDATION ENGINE – TECHNICAL DESIGN

### 9.1 Input Data
Normalized hourly forecast array containing: `timestamp` (ISO local string), `pm2_5`, `pm10`, `us_aqi`, optional weather (`temperature`, `wind_speed`, `precipitation`), `source`, and `fetched_at`.

### 9.2 `[UPDATED]` Window Generation Rules
* User selects duration **D ∈ {1, 2, 3} hours** (default: **2 hours**).
* **Upcoming-hours filter:** Slice only the next **24 upcoming hours** starting from the current local hour at the target location (skip past hours).
* Generate consecutive sliding windows of length **D** (e.g., `12:00–14:00`, `13:00–15:00`, ...).

### 9.3 `[UPDATED]` Average Concentration & Data Completeness
* Require **all D hourly PM2.5 values** in a window to be valid finite numbers (`pm2_5 !== null && Number.isFinite(pm2_5)`). Exclude incomplete windows.
* Compute:
  * `average_pm25 = sum(pm2_5) / D` (rounded to 1 decimal)
  * `average_pm10 = sum(valid pm10) / count(valid pm10)` (or `null` if all missing)

### 9.4 `[UPDATED]` Ranking & Diversity Selection
1. **Primary sort:** Lowest `average_pm25` ascending.
2. **Secondary tie-breaker:** Lowest `average_pm10` ascending, then earliest `start` time.
3. **Diversity pass (Top 3):** Select the #1 lowest window first; for #2 and #3, prefer windows that **do not overlap** with already-selected windows so users receive distinct options across the day. If fewer than 3 non-overlapping windows exist, fill remaining slots with the next lowest-PM2.5 windows.

### 9.5 `[UPDATED]` Output & Explanation Format
```json
{
  "location": "Kolkata",
  "duration_hours": 2,
  "baseline_24h_avg_pm25": 41.2,
  "recommendations": [
    {
      "rank": 1,
      "start": "2026-12-17T06:00",
      "end": "2026-12-17T08:00",
      "average_pm25": 23.5,
      "average_pm10": 39.0,
      "percent_better_than_avg": 43,
      "reason": "Lowest predicted PM2.5 (23.5 µg/m³) among evaluated windows — 43% lower than the 24h average (41.2 µg/m³)."
    }
  ],
  "disclaimer": "Relative forecast comparison based on Open-Meteo model data, not a guarantee of medically safe air.",
  "meta": {
    "source": "Open-Meteo Air Quality API",
    "fetched_at": "2026-12-17T06:15:00Z",
    "cache_hit": true
  }
}
```

### 9.6 Recommendation Limitations
* Disclose clearly in UI: forecasts are model estimates, low PM2.5 does not guarantee all pollutants are low, weather can shift conditions, and relative ranking does not establish medical safety.

---

## 10. DATABASE DESIGN – DYNAMODB

### Table 1: `AirQualityCache` *(Primary MVP Table)*
* **Billing Mode:** `PAY_PER_REQUEST`
* **Partition Key:** `location_key` (String) — `[UPDATED]` rounded to 2 decimal places, e.g. `"22.57_88.36"`.
* **Sort Key:** `timestamp` (String) — `[UPDATED]` prefixed record type + hour key, e.g. `"BUNDLE#2026-12-17T11"`.
* **Attributes:** `latitude`, `longitude`, `timezone`, `current` (map), `hourly` (list), `weather` (map), `source`, `data_type` (`"model_forecast"`), `fetched_at` (ISO string), **`expires_at`** (Number, Unix epoch seconds for DynamoDB TTL, set to `now + 1800` / 30 min).

### Tables 2 & 3 (`UserPreferences`, `Alerts`) — `[UPDATED]` Deferred Post-MVP
Use browser `localStorage` for saved locations and preferences in MVP; only add `UserPreferences` / `Alerts` DynamoDB tables if time permits after Day 3 deployment.

---

## 11. BACKEND API DESIGN

| Endpoint | Method | Query / Body | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/air-quality` | `GET` | `?lat=&lon=&name=` | Current pollutants, US AQI + weather context |
| `/api/forecast` | `GET` | `?lat=&lon=&hours=24` | Upcoming 24h hourly pollutants & trend |
| `/api/recommendations` | `GET` | `?lat=&lon=&duration=2&name=` | Ranked Top-3 comparatively cleaner windows |
| `/api/locations/search` | `GET` | `?q=kolkata` (or `?lat=&lon=` reverse) | Search cities / reverse-geocode coordinates |
| `/api/locations/compare` | `GET` | `?locations=lat1,lon1;lat2,lon2` | Multi-city comparison (up to 5 locations) |
| `/api/health` | `GET` | — | `[ADDED]` Health check & cache mode (`dynamodb` vs `memory`) |

### `[ADDED]` Standard JSON Envelope & CORS
* **Success:** `{ "success": true, "data": { ... }, "meta": { "source": "...", "fetched_at": "...", "cache_hit": false, "stale": false } }`
* **Error:** `{ "success": false, "error": { "code": "INVALID_COORDINATES", "message": "..." } }` with proper HTTP status (`400`, `404`, `502`, `504`).
* **CORS:** Enabled at API Gateway (`AllowOrigin: '*'`, `AllowMethods: 'GET,POST,OPTIONS'`, `AllowHeaders: 'Content-Type'`) and returned on every Lambda response.

---

## 12. FRONTEND DESIGN AND APPLICATION SCREENS

Build **four primary screens** with clear navigation, responsive desktop/mobile layouts, loading skeletons, error/retry banners, empty/no-data states, and **text + badge labels alongside colors** (never rely on red/yellow/green alone):

1. **Screen 1: Main Dashboard** — Logo, location search + GPS button + saved quick-chips (`Home`, `College`, `Office`), current US AQI badge + category label, PM2.5 & PM10 hero cards, secondary pollutant cards (`CO`, `NO2`, `SO2`, `O3`), weather context strip, last updated timestamp & freshness badge, and quick link to Best Time Window.
2. **Screen 2: Forecast** — 24-hour Recharts interactive line/area charts (PM2.5 & PM10 + pollutant toggle), hourly cards, trend badge (`Rising`, `Falling`, `Stable`), and source attribution.
3. **Screen 3: Best Time Window *(Most Prominent Screen)*** — Activity duration selector (`1h`, `2h`, `3h`), optional activity preset tags (`Walking`, `Running`, `Cycling`), Top-3 ranked window cards with average PM2.5/PM10, `% better than 24h avg`, plain-English explanation, freshness indicator, and mandatory relative-comparison disclaimer.
4. **Screen 4: Explore Map** — Interactive Leaflet + OpenStreetMap view centered on selected location, markers for compared Indian cities / saved locations (and optional CPCB stations if key configured), marker detail drawer, and side-by-side comparison table.

---

## 13. RECOMMENDED PROJECT DIRECTORY STRUCTURE

```text
clear-air-window/
|-- frontend/
|   |-- public/
|   |-- src/
|   |   |-- components/        # Navbar, LocationSearch, PollutantCard, WindowCard, MapView, DisclaimerBanner
|   |   |-- pages/             # DashboardPage, ForecastPage, BestWindowPage, ExploreMapPage
|   |   |-- hooks/             # useGeolocation, useAirQuality, useSavedLocations
|   |   |-- services/          # apiClient.ts
|   |   |-- utils/             # aqiLabels.ts, formatters.ts
|   |   |-- types/             # api.ts
|   |   |-- App.tsx
|   |   |-- main.tsx
|   |   |-- index.css
|   |-- .env.example           # [ADDED] VITE_API_BASE_URL=http://localhost:3001
|   |-- package.json
|
|-- backend/
|   |-- functions/
|   |   |-- get-air-quality/
|   |   |-- get-forecast/
|   |   |-- get-recommendations/
|   |   |-- search-locations/
|   |   |-- compare-locations/
|   |-- shared/                # [UPDATED] Core TS services shared by all Lambdas & local dev
|   |   |-- clients/           # openMeteo.ts, geocoding.ts, cpcb.ts (optional)
|   |   |-- cache/             # cacheStore.ts (DynamoDB + in-memory fallback)
|   |   |-- engine/            # recommendationEngine.ts
|   |   |-- utils/             # validation.ts, response.ts
|   |   |-- types/             # domain.ts
|   |-- dev-server/            # [ADDED] Local Express server (localhost:3001) for MERN-style dev
|   |-- tests/                 # [ADDED] Unit tests for recommendationEngine & validation
|   |-- .env.example
|   |-- package.json
|
|-- infrastructure/
|   |-- template.yaml          # AWS SAM (API Gateway, 5 Lambdas, DynamoDB AirQualityCache, CloudWatch)
|   |-- samconfig.toml         # [ADDED] SAM deploy defaults
|   |-- dynamodb/              # Table schema reference
|
|-- docs/
|   |-- CLEAR-AIR-WINDOW-REFINED-BLUEPRINT.md
|   |-- architecture.md
|   |-- api-documentation.md
|   |-- setup-guide.md
|
|-- package.json               # [ADDED] Root convenience scripts
|-- README.md
|-- .gitignore
```

---

## 14. `[UPDATED]` DEVELOPMENT ROADMAP – FOUR-DAY PLAN (DEC 17–20)

* **DAY 1 – Dec 17 (Foundation, Data Integration & Core UI):**
  1. Scaffold repo (`frontend/`, `backend/`, `infrastructure/`, `docs/`) and initialize GitHub repo.
  2. Set up React + Vite + TypeScript + Tailwind CSS + Recharts + Leaflet.
  3. Build `backend/shared/` (Open-Meteo Air Quality, Weather, Geocoding clients, normalization, in-memory/DynamoDB cache abstraction) + local Express dev server on `:3001`.
  4. Build Recommendation Engine (`recommendationEngine.ts`) + unit tests.
  5. Wire Screen 1 (Dashboard + Location Search/GPS) & Screen 3 (Best Time Window) locally end-to-end.
* **DAY 2 – Dec 18 (Forecasts, Map, & Early AWS Deployment):**
  1. Complete Screen 2 (24h Recharts Forecast) & Screen 4 (Explore Map + Multi-City Comparison + `localStorage` Saved Locations).
  2. Add loading skeletons, error/retry states, stale-data warnings, and non-color-only accessible badges.
  3. Install AWS CLI + AWS SAM CLI on Windows; deploy `infrastructure/template.yaml` (API Gateway + Lambdas + DynamoDB `AirQualityCache` + CloudWatch) to AWS.
  4. Connect React frontend to AWS Amplify and point `VITE_API_BASE_URL` to API Gateway.
* **DAY 3 – Dec 19 (Verification, Polish & Optional Enhancements):**
  1. Verify DynamoDB cache hits/TTL and CloudWatch logs in AWS Console.
  2. Optional Priority 2/3 enhancements *only if MVP is live*: optional CPCB station overlay or activity presets / statistical trend badge.
  3. Cross-device responsive testing (desktop + mobile) and edge-case testing (API timeouts, invalid coords, null hours).
* **DAY 4 – Dec 20 (Final Testing, Docs & Submission Before Midnight IST):**
  1. Final bug fixes and live smoke test on the Amplify public URL.
  2. Complete `README.md`, `docs/` (`architecture.md`, `api-documentation.md`, `setup-guide.md`), and architecture diagram.
  3. Record 3-minute demo video showing live deployed application (following Section 19.2 structure).
  4. Submit public GitHub repo, live Amplify URL, demo video, and project write-up before midnight IST.

---

## 15. TEAM STRUCTURE & 16. TESTING STRATEGY

* **Team Split:** If working solo or in a 2-member team (per Section 15), combine Frontend + Recommendation Engine (`frontend/` + `backend/shared/engine/`) and Backend + AWS Infrastructure (`backend/functions/` + `infrastructure/`).
* **`[ADDED]` Concrete Automated & Manual Checks:**
  * **Recommendation Engine Unit Tests (`node --test` or `vitest`):** verify lowest PM2.5 ranking, 1h/2h/3h durations, exclusion of past hours, exclusion of windows with `null` values, diversity across top-3, and tie-breaking by PM10.
  * **API & Error Tests:** invalid lat/lon (`400`), missing query params (`400`), upstream timeout fallback to stale cache (`stale: true`), empty geocoding results (`200 []`).
  * **UI Checks:** Desktop + mobile breakpoints, loading/error/no-data states, Leaflet map rendering, readable text labels alongside colors.

---

## 17. SECURITY AND PERFORMANCE
* Never expose secrets or AWS credentials in `frontend/`.
* Least-privilege IAM roles in SAM `template.yaml` (each Lambda only gets access to `AirQualityCache`).
* Strict query validation, API Gateway throttling, HTTPS (Amplify + API Gateway default), and `15–30 min` DynamoDB caching with `5s` upstream timeouts.

---

## 18. `[UPDATED]` DEPLOYMENT ARCHITECTURE (MERN-FRIENDLY AWS STEPS)

* **Step 1 — Prerequisites (One-Time on Windows):**
  * Create/sign in to AWS Account (Free Tier).
  * Install **AWS CLI v2** and **AWS SAM CLI**, then run `aws configure`.
* **Step 2 — Backend Deploy (AWS SAM):**
  ```powershell
  cd infrastructure
  sam build
  sam deploy --guided
  ```
  Copy the output `ApiBaseUrl` (e.g., `https://xxxx.execute-api.ap-south-1.amazonaws.com/Prod`).
* **Step 3 — Frontend Deploy (AWS Amplify):**
  * Push repo to GitHub → Open AWS Amplify Console → *"Host web app"* → Connect GitHub branch (`frontend` root / `npm run build` / `dist` output).
  * Add Environment Variable `VITE_API_BASE_URL` = your API Gateway `ApiBaseUrl`.
* **Step 4 — Verify:** Check CloudWatch Logs for Lambda requests and DynamoDB `AirQualityCache` items.

---

## 19 – 23. SUBMISSION, SUCCESS CRITERIA & FINAL DEFINITION

* **Submission Deliverables:** (1) Public GitHub repository with source, README, docs, architecture diagram, and license; (2) 3-minute working demo video; (3) Project write-up covering all 14 points in Section 19.3.
* **MVP Success Criteria:** User can select/detect location → real Open-Meteo data retrieved via AWS API Gateway + Lambda + DynamoDB → pollutants & 24h forecasts displayed → Best Time Window Engine ranks upcoming cleaner windows with clear explanations → publicly deployed on AWS Amplify + documented in public GitHub repo.
