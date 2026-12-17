import type { APIGatewayProxyResult } from 'aws-lambda';
import type { ApiMeta } from '../types/domain.js';
import { ValidationError } from './validation.js';

export const CORS_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
};

export interface JsonEnvelope<T> {
  success: true;
  data: T;
  meta: ApiMeta;
}

export interface ErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export function okResponse<T>(data: T, meta: ApiMeta, statusCode = 200): APIGatewayProxyResult {
  const body: JsonEnvelope<T> = { success: true, data, meta };
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(body),
  };
}

export function errorResponse(err: unknown): APIGatewayProxyResult {
  if (err instanceof ValidationError) {
    const body: ErrorEnvelope = {
      success: false,
      error: { code: err.code, message: err.message },
    };
    return {
      statusCode: err.statusCode,
      headers: CORS_HEADERS,
      body: JSON.stringify(body),
    };
  }

  const isTimeout = err instanceof Error && (err.name === 'AbortError' || /timeout/i.test(err.message));
  const statusCode = isTimeout ? 504 : 502;
  const code = isTimeout ? 'UPSTREAM_TIMEOUT' : 'INTERNAL_OR_UPSTREAM_ERROR';
  const message =
    err instanceof Error ? err.message : 'An unexpected error occurred while processing your request.';

  console.error(JSON.stringify({ level: 'error', code, message }));

  const body: ErrorEnvelope = {
    success: false,
    error: { code, message },
  };
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(body),
  };
}
