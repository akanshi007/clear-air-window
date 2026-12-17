const FLAKES = [
  { left: '4%', delay: '0s', duration: '11s', size: 4 },
  { left: '11%', delay: '3s', duration: '14s', size: 3 },
  { left: '18%', delay: '1.5s', duration: '12s', size: 5 },
  { left: '25%', delay: '5s', duration: '15s', size: 3 },
  { left: '33%', delay: '2s', duration: '13s', size: 4 },
  { left: '41%', delay: '6s', duration: '12s', size: 3 },
  { left: '49%', delay: '0.8s', duration: '16s', size: 4 },
  { left: '57%', delay: '4s', duration: '11s', size: 3 },
  { left: '64%', delay: '2.5s', duration: '14s', size: 5 },
  { left: '72%', delay: '5.5s', duration: '13s', size: 3 },
  { left: '80%', delay: '1.2s', duration: '15s', size: 4 },
  { left: '88%', delay: '3.5s', duration: '12s', size: 3 },
  { left: '95%', delay: '0.4s', duration: '14s', size: 4 },
];

export function SnowfallOverlay() {
  return (
    <div
      aria-hidden="true"
      className="snowfall-layer pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {FLAKES.map((flake, idx) => (
        <span
          key={idx}
          className="snowflake-dot"
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            animationDelay: flake.delay,
            animationDuration: flake.duration,
          }}
        />
      ))}
    </div>
  );
}
