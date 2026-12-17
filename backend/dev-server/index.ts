import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import cors from 'cors';
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { handler as getAirQuality } from '../functions/get-air-quality/index.js';
import { handler as getForecast } from '../functions/get-forecast/index.js';
import { handler as getRecommendations } from '../functions/get-recommendations/index.js';
import { handler as searchLocations } from '../functions/search-locations/index.js';
import { handler as compareLocations } from '../functions/compare-locations/index.js';
import { getCacheStore } from '../shared/cache/cacheStore.js';

const app = express();
const port = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json());

function toApiGatewayEvent(req: Request): APIGatewayProxyEvent {
  const queryStringParameters: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(req.query)) {
    queryStringParameters[k] = Array.isArray(v) ? String(v[0]) : v !== undefined ? String(v) : undefined;
  }
  return {
    httpMethod: req.method,
    path: req.path,
    headers: req.headers as Record<string, string>,
    queryStringParameters,
    body: req.body ? JSON.stringify(req.body) : null,
  } as unknown as APIGatewayProxyEvent;
}

function adaptLambda(lambdaFn: (event: APIGatewayProxyEvent) => Promise<APIGatewayProxyResult>) {
  return async (req: Request, res: Response) => {
    const result = await lambdaFn(toApiGatewayEvent(req));
    if (result.headers) {
      for (const [key, val] of Object.entries(result.headers)) {
        if (val !== undefined) res.setHeader(key, String(val));
      }
    }
    res.status(result.statusCode).send(result.body);
  };
}

app.get('/api/health', (_req, res) => {
  const cacheStore = getCacheStore();
  res.json({
    success: true,
    data: {
      status: 'ok',
      cache_mode: cacheStore.mode,
      timestamp: new Date().toISOString(),
    },
    meta: {
      source: 'Clear Air Window Local Dev Server',
      data_type: 'model_forecast',
      fetched_at: new Date().toISOString(),
      cache_hit: false,
      stale: false,
    },
  });
});

app.get('/api/air-quality', adaptLambda(getAirQuality));
app.get('/api/forecast', adaptLambda(getForecast));
app.get('/api/recommendations', adaptLambda(getRecommendations));
app.get('/api/locations/search', adaptLambda(searchLocations));
app.get('/api/locations/compare', adaptLambda(compareLocations));

app.listen(port, () => {
  console.log(`Clear Air Window local dev server listening on http://localhost:${port}`);
  console.log(`Cache mode: ${getCacheStore().mode}`);
});
