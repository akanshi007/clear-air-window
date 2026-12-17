# 3-Minute Demo Video Script (Section 19.2)

- **0:00 – 0:20 (Problem):** Explain how winter air pollution affects daily outdoor routines in Indian cities, and why static AQI numbers alone don't tell people *when* it's comparatively better to step outside.
- **0:20 – 0:45 (Introduce Clear Air Window):** Show the live application (`Time Planner` screen) and explain the value proposition: *"Don't just tell people how polluted the air is. Help them decide when and where they can find comparatively cleaner air."*
- **0:45 – 1:20 (Location Selection & Current Air):** Click **Change Location**, pick `India → State → City/Village` (or `Detect GPS`), switch to **Current Air**, and highlight US AQI category labels, PM2.5/PM10, gaseous pollutants, weather context, and the personal PM2.5 threshold alert strip.
- **1:20 – 1:55 (24h Forecast & Trend Analysis):** Switch to **24h Forecast**, toggle `PM2.5` / `PM10` / `US AQI`, point out the statistical trend insight and hourly grid.
- **1:55 – 2:30 (Best Time Window & Local Map):** Switch back to **Time Planner**, toggle `1h / 2h / 3h` and activity presets (`Walk` / `Cycle`), explain how the Top-3 diverse windows and `% lower than 24h avg` are computed alongside the limitations note, then open **Local Area Map** to show regional comparison.
- **2:30 – 2:50 (AWS Serverless Architecture):** Briefly show `infrastructure/template.yaml` (Amplify → API Gateway → Lambda → DynamoDB `AirQualityCache` with TTL → CloudWatch).
- **2:50 – 3:00 (Impact):** Wrap up with how Clear Air Window turns open environmental forecasts into practical daily decisions.
