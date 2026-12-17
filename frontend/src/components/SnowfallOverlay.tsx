const FLAKES = [
  { left: '2%', delay: '0s', duration: '11s', size: 14, kind: 'snow', color: '#dc2626' },
  { left: '7%', delay: '2.1s', duration: '13s', size: 12, kind: 'star', color: '#f59e0b' },
  { left: '12%', delay: '1.0s', duration: '10s', size: 15, kind: 'snow', color: '#38bdf8' },
  { left: '18%', delay: '3.8s', duration: '14s', size: 11, kind: 'dot', color: '#16a34a' },
  { left: '24%', delay: '1.7s', duration: '12s', size: 14, kind: 'snow', color: '#dc2626' },
  { left: '31%', delay: '4.8s', duration: '11s', size: 12, kind: 'star', color: '#f59e0b' },
  { left: '37%', delay: '0.5s', duration: '15s', size: 15, kind: 'snow', color: '#60a5fa' },
  { left: '44%', delay: '3.2s', duration: '10.5s', size: 11, kind: 'dot', color: '#dc2626' },
  { left: '50%', delay: '1.9s', duration: '13s', size: 14, kind: 'snow', color: '#16a34a' },
  { left: '57%', delay: '4.4s', duration: '12s', size: 12, kind: 'star', color: '#f59e0b' },
  { left: '63%', delay: '0.9s', duration: '14s', size: 15, kind: 'snow', color: '#dc2626' },
  { left: '70%', delay: '2.8s', duration: '11s', size: 11, kind: 'dot', color: '#38bdf8' },
  { left: '76%', delay: '0.2s', duration: '13s', size: 14, kind: 'snow', color: '#16a34a' },
  { left: '83%', delay: '3.7s', duration: '12s', size: 12, kind: 'star', color: '#f59e0b' },
  { left: '89%', delay: '1.6s', duration: '14s', size: 15, kind: 'snow', color: '#dc2626' },
  { left: '95%', delay: '2.4s', duration: '11.5s', size: 12, kind: 'snow', color: '#60a5fa' },
] as const;

export function SnowfallOverlay() {
  return (
    <div
      aria-hidden="true"
      className="snowfall-layer pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {FLAKES.map((flake, idx) => (
        <span
          key={idx}
          className="snowflake-dot select-none font-bold leading-none"
          style={{
            left: flake.left,
            fontSize: `${flake.size}px`,
            color: flake.color,
            textShadow: '0 0 6px rgba(255,255,255,0.9)',
            backgroundColor: flake.kind === 'dot' ? flake.color : 'transparent',
            width: flake.kind === 'dot' ? '7px' : undefined,
            height: flake.kind === 'dot' ? '7px' : undefined,
            animationDelay: flake.delay,
            animationDuration: flake.duration,
          }}
        >
          {flake.kind === 'snow' ? '❄' : flake.kind === 'star' ? '✦' : ''}
        </span>
      ))}
    </div>
  );
}
