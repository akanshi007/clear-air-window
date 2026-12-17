const FLAKES = [
  { left: '3%', delay: '0s', duration: '10s', size: 6 },
  { left: '9%', delay: '2.5s', duration: '13s', size: 4 },
  { left: '15%', delay: '1.2s', duration: '11s', size: 7 },
  { left: '22%', delay: '4.2s', duration: '14s', size: 5 },
  { left: '29%', delay: '1.8s', duration: '12s', size: 6 },
  { left: '36%', delay: '5.5s', duration: '11s', size: 4 },
  { left: '43%', delay: '0.6s', duration: '15s', size: 7 },
  { left: '50%', delay: '3.6s', duration: '10s', size: 5 },
  { left: '57%', delay: '2.1s', duration: '13s', size: 6 },
  { left: '64%', delay: '4.8s', duration: '12s', size: 4 },
  { left: '71%', delay: '1.0s', duration: '14s', size: 7 },
  { left: '78%', delay: '3.0s', duration: '11s', size: 5 },
  { left: '85%', delay: '0.3s', duration: '13s', size: 6 },
  { left: '92%', delay: '4.0s', duration: '12s', size: 5 },
  { left: '97%', delay: '2.0s', duration: '14s', size: 4 },
];

export function SnowfallOverlay({ variant }: { variant: 'winter' | 'christmas' }) {
  return (
    <div
      aria-hidden="true"
      className="snowfall-layer pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {FLAKES.map((flake, idx) => {
        const bg =
          variant === 'christmas'
            ? idx % 4 === 0
              ? '#dc2626'
              : idx % 4 === 2
                ? '#16a34a'
                : '#e2e8f0'
            : '#60a5fa';
        return (
          <span
            key={idx}
            className="snowflake-dot"
            style={{
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              backgroundColor: bg,
              boxShadow: variant === 'winter' ? '0 0 4px rgba(255,255,255,0.9)' : undefined,
              animationDelay: flake.delay,
              animationDuration: flake.duration,
            }}
          />
        );
      })}
    </div>
  );
}
