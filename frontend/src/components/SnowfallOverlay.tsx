const CRYSTAL_FLAKES = [
  { left: '3%', delay: '0s', duration: '9.5s', size: 22, kind: 'crystal' },
  { left: '7%', delay: '2.2s', duration: '12s', size: 9, kind: 'snowdot' },
  { left: '12%', delay: '1.0s', duration: '10.5s', size: 18, kind: 'crystal' },
  { left: '16%', delay: '3.6s', duration: '13s', size: 8, kind: 'green' },
  { left: '21%', delay: '0.6s', duration: '11.5s', size: 24, kind: 'crystal' },
  { left: '26%', delay: '2.8s', duration: '10s', size: 9, kind: 'snowdot' },
  { left: '31%', delay: '4.1s', duration: '12.5s', size: 19, kind: 'crystal' },
  { left: '36%', delay: '1.4s', duration: '11s', size: 8, kind: 'red' },
  { left: '42%', delay: '3.0s', duration: '9.8s', size: 22, kind: 'crystal' },
  { left: '47%', delay: '0.3s', duration: '13.5s', size: 10, kind: 'snowdot' },
  { left: '52%', delay: '2.5s', duration: '10.8s', size: 20, kind: 'crystal' },
  { left: '58%', delay: '4.5s', duration: '12s', size: 8, kind: 'green' },
  { left: '63%', delay: '0.9s', duration: '11.2s', size: 23, kind: 'crystal' },
  { left: '68%', delay: '3.4s', duration: '13s', size: 9, kind: 'snowdot' },
  { left: '74%', delay: '1.7s', duration: '10.2s', size: 19, kind: 'crystal' },
  { left: '79%', delay: '4.0s', duration: '12.5s', size: 8, kind: 'red' },
  { left: '84%', delay: '0.5s', duration: '11s', size: 24, kind: 'crystal' },
  { left: '89%', delay: '2.9s', duration: '13.2s', size: 9, kind: 'snowdot' },
  { left: '94%', delay: '1.3s', duration: '10.5s', size: 20, kind: 'crystal' },
  { left: '97%', delay: '3.7s', duration: '12s', size: 8, kind: 'green' },
] as const;

const FAIRY_LIGHTS = [
  { left: '7%', top: '70px', size: 11, color: '#dc2626', glow: 'rgba(220, 38, 38, 0.5)', delay: '0s', duration: '2.8s' },
  { left: '21%', top: '82px', size: 12, color: '#16a34a', glow: 'rgba(22, 163, 74, 0.5)', delay: '0.7s', duration: '3.3s' },
  { left: '36%', top: '72px', size: 10, color: '#f59e0b', glow: 'rgba(245, 158, 11, 0.55)', delay: '1.2s', duration: '3.0s' },
  { left: '51%', top: '84px', size: 11, color: '#dc2626', glow: 'rgba(220, 38, 38, 0.5)', delay: '0.4s', duration: '3.4s' },
  { left: '66%', top: '72px', size: 12, color: '#16a34a', glow: 'rgba(22, 163, 74, 0.5)', delay: '1.5s', duration: '2.9s' },
  { left: '80%', top: '82px', size: 10, color: '#f59e0b', glow: 'rgba(245, 158, 11, 0.55)', delay: '0.9s', duration: '3.2s' },
  { left: '93%', top: '74px', size: 11, color: '#dc2626', glow: 'rgba(220, 38, 38, 0.5)', delay: '1.1s', duration: '3.1s' },
] as const;

function SnowflakeCrystalSvg({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      style={{ filter: 'drop-shadow(0 1px 4px rgba(15, 23, 42, 0.32))' }}
    >
      <g stroke="#2563eb" strokeOpacity="0.65" strokeWidth="3.2" strokeLinecap="round">
        <line x1="12" y1="2" x2="12" y2="22" />
        <line x1="3.34" y1="7" x2="20.66" y2="17" />
        <line x1="20.66" y1="7" x2="3.34" y2="17" />
      </g>
      <g stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round">
        <line x1="12" y1="2" x2="12" y2="22" />
        <line x1="3.34" y1="7" x2="20.66" y2="17" />
        <line x1="20.66" y1="7" x2="3.34" y2="17" />
        <path d="M9.5 4.8 L12 7.2 L14.5 4.8" />
        <path d="M9.5 19.2 L12 16.8 L14.5 19.2" />
      </g>
    </svg>
  );
}

export function SnowfallOverlay() {
  return (
    <div
      aria-hidden="true"
      className="snowfall-layer pointer-events-none fixed inset-0 z-20 overflow-hidden"
    >
      {/* Frosted crimson + evergreen festive top atmosphere wash */}
      <div
        className="absolute inset-x-0 top-0 h-44 opacity-70"
        style={{
          background:
            'radial-gradient(ellipse 70% 60% at 25% 0%, rgba(220, 38, 38, 0.12), transparent 70%), radial-gradient(ellipse 70% 60% at 75% 0%, rgba(22, 163, 74, 0.12), transparent 70%)',
        }}
      />

      {/* Soft defocused Christmas fairy-light bokeh */}
      {FAIRY_LIGHTS.map((orb, idx) => (
        <span
          key={`light-${idx}`}
          className="festive-bokeh-orb absolute rounded-full blur-[1px]"
          style={{
            left: orb.left,
            top: orb.top,
            width: `${orb.size}px`,
            height: `${orb.size}px`,
            backgroundColor: orb.color,
            boxShadow: `0 0 20px 6px ${orb.glow}`,
            animationDelay: orb.delay,
            animationDuration: orb.duration,
          }}
        />
      ))}

      {/* High-contrast frosted snowfall & pine/holly sparkles across the viewport */}
      {CRYSTAL_FLAKES.map((flake, idx) => (
        <span
          key={`snow-${idx}`}
          className="snowflake-dot select-none"
          style={{
            left: flake.left,
            animationDelay: flake.delay,
            animationDuration: flake.duration,
          }}
        >
          {flake.kind === 'crystal' ? (
            <SnowflakeCrystalSvg size={flake.size} />
          ) : flake.kind === 'snowdot' ? (
            <span
              className="block rounded-full border border-[#60a5fa]/70 bg-white"
              style={{
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                boxShadow: '0 1px 6px rgba(37, 99, 235, 0.38)',
              }}
            />
          ) : flake.kind === 'green' ? (
            <span
              className="block rounded-full bg-[#16a34a]/80"
              style={{
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                boxShadow: '0 0 10px rgba(22, 163, 74, 0.65)',
              }}
            />
          ) : (
            <span
              className="block rounded-full bg-[#dc2626]/75"
              style={{
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                boxShadow: '0 0 10px rgba(220, 38, 38, 0.6)',
              }}
            />
          )}
        </span>
      ))}
    </div>
  );
}
