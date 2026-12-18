export class ValidationError extends Error {
  readonly code: string;
  readonly statusCode: number;

  constructor(code: string, message: string, statusCode = 400) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function parseCoordinates(
  latRaw: string | undefined,
  lonRaw: string | undefined
): { lat: number; lon: number } {
  if (latRaw === undefined || lonRaw === undefined || latRaw.trim() === '' || lonRaw.trim() === '') {
    throw new ValidationError(
      'MISSING_COORDINATES',
      'Both "lat" and "lon" query parameters are required.'
    );
  }

  const lat = Number(latRaw);
  const lon = Number(lonRaw);

  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new ValidationError(
      'INVALID_LATITUDE',
      'Latitude "lat" must be a finite number between -90 and 90.'
    );
  }

  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    throw new ValidationError(
      'INVALID_LONGITUDE',
      'Longitude "lon" must be a finite number between -180 and 180.'
    );
  }

  return { lat, lon };
}

export function parseDurationHours(durationRaw: string | undefined, defaultDuration = 2): 1 | 2 | 3 {
  if (durationRaw === undefined || durationRaw.trim() === '') {
    return defaultDuration as 1 | 2 | 3;
  }
  const num = Number(durationRaw);
  if (num !== 1 && num !== 2 && num !== 3) {
    throw new ValidationError(
      'INVALID_DURATION',
      'Parameter "duration" must be 1, 2, or 3 hours.'
    );
  }
  return num;
}

export function parseForecastHours(hoursRaw: string | undefined, defaultHours = 24): number {
  if (hoursRaw === undefined || hoursRaw.trim() === '') {
    return defaultHours;
  }
  const num = Number(hoursRaw);
  if (!Number.isInteger(num) || num < 1 || num > 48) {
    throw new ValidationError(
      'INVALID_HOURS',
      'Parameter "hours" must be an integer between 1 and 48.'
    );
  }
  return num;
}

/**
 * Normalizes coordinates to a 2-decimal grid (~1.1 km) so minor GPS jitter hits the same cache key.
 */
export function buildLocationKey(lat: number, lon: number): string {
  return `${lat.toFixed(2)}_${lon.toFixed(2)}`;
}

export function parseHistoryDays(daysRaw: string | undefined, defaultDays = 7): number {
  if (daysRaw === undefined || daysRaw.trim() === '') {
    return defaultDays;
  }
  const num = Number(daysRaw);
  if (!Number.isInteger(num) || num < 1 || num > 30) {
    throw new ValidationError(
      'INVALID_DAYS',
      'Parameter "days" must be an integer between 1 and 30.'
    );
  }
  return num;
}

export function parseUserId(userIdRaw: string | undefined, defaultId = 'default-user'): string {
  const cleaned = (userIdRaw || defaultId).trim();
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(cleaned)) {
    throw new ValidationError(
      'INVALID_USER_ID',
      'Parameter "user_id" must be 1–64 alphanumeric, underscore, or hyphen characters.'
    );
  }
  return cleaned;
}
