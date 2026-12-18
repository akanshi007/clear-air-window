# Clear Air Window — Hackathon Project Write-Up

1. **Project Name:** Clear Air Window – Intelligent Outdoor Activity Planner
2. **Problem Statement:** Traditional AQI apps only report current pollution levels without helping people in Indian cities identify *when* over the next 24 hours or *where* nearby conditions are comparatively cleaner for walking, running, cycling, or commuting.
3. **Proposed Solution:** Clear Air Window analyses upcoming hourly forecasts and weather context to rank consecutive time windows (1h, 2h, 3h) by lowest predicted PM2.5 and provides plain-English explanations, interactive 24-hour curves, and focused regional comparisons.
4. **Target Audience:** Students commuting to college, joggers and cyclists, office commuters, parents planning outdoor time, and environmental awareness communities across Indian cities, towns, and villages.
5. **Main Features:**
   - Hierarchical India Location Selector (`Country → State / UT → City / District → District / Town / Village`) + optional Browser GPS.
   - Best Time Window Recommendation Engine (top-3 diverse upcoming slots with `% lower than 24h average` explanations and health limitations disclosure).
   - Current Air Quality Dashboard (US AQI Open-Meteo model badge, PM2.5, PM10, O3, NO2, SO2, CO, weather context, and configurable PM2.5 threshold alerts backed by DynamoDB & Amazon SNS).
   - 24-Hour Trajectory Chart + Statistical Trend & Spike Analysis + 7-Day Historical Trends.
   - AI-Powered Pollution Assistant (Amazon Bedrock grounded on live forecast & recommendation JSON).
   - Focused Local Area Map (Leaflet + OpenStreetMap) & State / Major Metro Comparison Table.
6. **Technology Stack:** React 18, TypeScript, Vite, Tailwind CSS, Recharts, Leaflet; Node.js 20 + TypeScript AWS Lambda functions (`esbuild`), Express local dev adapter, AWS SAM, Amazon DynamoDB, Amazon SNS, Amazon Bedrock, Amazon EventBridge, AWS API Gateway, GitHub Pages / AWS Amplify, and Amazon CloudWatch.
7. **Architecture:** Three-layer serverless & GitHub-deployable architecture—React frontend (GitHub Pages / Amplify) → API Gateway HTTP API / Express Dev Adapter → 11 Lambda handlers (`shared/` domain engine + AWS SDK v3 clients) → Open-Meteo APIs (+ optional CPCB), DynamoDB (`AirQualityCache`, `UserPreferences`, `Alerts`), Amazon SNS, Amazon Bedrock, and EventBridge.
8. **AWS Service Usage:** Amazon DynamoDB (`AirQualityCache` with `expires_at` TTL, `UserPreferences`, `Alerts`), Amazon SNS (threshold alert subscriptions & publishing), Amazon Bedrock (`ConverseCommand` AI assistant), Amazon EventBridge (`rate(30 minutes)` scheduled refresh & alert evaluation), AWS Lambda (11 Node.js 20 handlers), AWS API Gateway (`HttpApi` with CORS), Amazon CloudWatch (JSON logs, custom metrics, API 5XX alarm), and AWS Amplify (`amplify.yml`).
9. **External Data Sources:** Open-Meteo Air Quality API (forecast & 7-day historical model estimates), Open-Meteo Weather API, Open-Meteo Geocoding API, OpenStreetMap Nominatim reverse-geocoding, and optional CPCB / `data.gov.in` station enrichment (always labelled separately from model forecasts).
10. **Recommendation Algorithm:** Filters upcoming local hours (next 24h), generates sliding 1h/2h/3h windows, excludes incomplete (`null`) windows, ranks by lowest average PM2.5 (tie-breaking on PM10 and start time), selects 3 diverse non-overlapping windows where possible, and explains results relative to the 24h baseline average.
11. **Implementation Details:** Built cleanly in TypeScript end-to-end with unit tests (`node --test` via `tsx`) for window ranking, null exclusion, diversity selection, statistical trend/spike detection, preferences/alerts/assistant handlers, and coordinate validation.
12. **Future Improvements:** Expanded CPCB station coverage with verified API keys, Amazon Cognito authenticated user profiles, and multi-language voice/UI guidance.
13. **GitHub Link:** `https://github.com/hiteshkumar8788-del/clear-air-window`
14. **Demo Video Link:** `<Add your 3-minute YouTube/Loom demo video URL here>`
