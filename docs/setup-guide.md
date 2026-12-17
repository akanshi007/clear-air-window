# Setup & AWS Deployment Guide

## Local Development (Windows / MERN Workflow)

1. Copy `.env.example` to `.env` in `backend/` and `frontend/` if needed (defaults work out of the box).
2. Install packages:
   ```powershell
   npm --prefix backend install
   npm --prefix frontend install
   ```
3. Run backend & frontend in two terminals:
   ```powershell
   npm run dev:backend
   npm run dev:frontend
   ```

## Deploying Backend to AWS (SAM)

1. Install **AWS CLI v2** and **AWS SAM CLI**, then run `aws configure`.
2. Deploy from `infrastructure/`:
   ```powershell
   cd infrastructure
   sam build
   sam deploy --guided
   ```
3. Note the `ApiBaseUrl` CloudFormation output.

## Deploying Frontend to AWS Amplify

1. Push this repository to GitHub.
2. In AWS Amplify Console, connect the GitHub repository and set the app root to `frontend` (build command: `npm run build`, output directory: `dist`).
3. Add environment variable `VITE_API_BASE_URL` with your API Gateway `ApiBaseUrl`.
