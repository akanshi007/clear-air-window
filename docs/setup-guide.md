# Setup & Deployment Guide

## 1. Local Development (Windows / Full Stack)

1. Copy `.env.example` to `.env` in `backend/` and `frontend/` if needed (local fallbacks work out of the box).
2. Install packages:
   ```powershell
   npm --prefix backend install
   npm --prefix frontend install
   ```
3. To connect your local backend directly to real AWS services (DynamoDB, SNS, Bedrock, CloudWatch) without hosting on AWS:
   - Configure AWS credentials locally (`aws configure` or `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` / `AWS_REGION`).
   - Populate `CACHE_TABLE_NAME`, `PREFERENCES_TABLE_NAME`, `ALERTS_TABLE_NAME`, `ALERTS_SNS_TOPIC_ARN`, `BEDROCK_MODEL_ID`, and `ENABLE_CLOUDWATCH_METRICS=true` in `backend/.env`.
4. Run backend & frontend in two terminals:
   ```powershell
   npm run dev:backend
   npm run dev:frontend
   ```

## 2. Deploying on GitHub (CI + GitHub Pages)

This repository includes `.github/workflows/ci-and-pages.yml`:
1. Push your code to the `main` branch on GitHub.
2. In your GitHub repository, open **Settings → Pages → Source** and select **GitHub Actions**.
3. *(Optional)* If you also connect a backend API URL, add repository variable `VITE_API_BASE_URL` under **Settings → Secrets and variables → Actions → Variables**. Without it, the static GitHub Pages build automatically uses live Open-Meteo browser mode so all screens remain interactive.
4. The workflow runs backend unit tests, typechecks, Lambda builds, frontend build, and publishes `frontend/dist` to GitHub Pages.

## 3. Optional Backend AWS SAM Deployment

If you later choose to deploy the serverless backend (`infrastructure/template.yaml`) to AWS:
```powershell
cd infrastructure
sam build
sam deploy --guided
```
Then set `VITE_API_BASE_URL` to the `ApiBaseUrl` CloudFormation output.
