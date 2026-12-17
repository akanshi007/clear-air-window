export function formatHourLabel(isoLocal: string): string {
  const [, timePart = '00:00'] = isoLocal.split('T');
  const [hourStr, minStr = '00'] = timePart.split(':');
  const h = Number(hourStr);
  if (!Number.isFinite(h)) return isoLocal;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${minStr} ${suffix}`;
}

export function formatShortHour(isoLocal: string): string {
  const [, timePart = '00:00'] = isoLocal.split('T');
  const h = Number(timePart.split(':')[0]);
  if (!Number.isFinite(h)) return isoLocal;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12} ${suffix}`;
}

export function formatWindowRange(startIso: string, endIso: string): string {
  return `${formatHourLabel(startIso)} – ${formatHourLabel(endIso)}`;
}

export function formatDayTag(isoLocal: string): string {
  const [datePart] = isoLocal.split('T');
  if (!datePart) return '';
  const parts = datePart.split('-').map(Number);
  if (parts.length !== 3) return datePart;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

export function formatTimestampReadable(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    day: 'numeric',
    month: 'short',
    hour12: true,
  });
}

export function formatMetric(value: number | null | undefined, unit: string, decimals = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'N/A';
  return `${value.toFixed(decimals)} ${unit}`;
}
