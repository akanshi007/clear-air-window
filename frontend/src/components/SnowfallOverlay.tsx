const CRYSTAL_FLAKES = [
  { left: '1.5%', delay: '0s', duration: '10s', size: 22, kind: 'crystal' },
  { left: '3.2%', delay: '2.4s', duration: '12.5s', size: 9, kind: 'snowdot' },
  { left: '5%', delay: '1.1s', duration: '11s', size: 18, kind: 'crystal' },
  { left: '6.8%', delay: '3.8s', duration: '13.5s', size: 8, kind: 'green' },
  { left: '8.5%', delay: '0.6s', duration: '11.8s', size: 20, kind: 'crystal' },
  { left: '2.4%', delay: '4.5s', duration: '12s', size: 8, kind: 'red' },
  { left: '6%', delay: '2.9s', duration: '10.5s', size: 9, kind: 'snowdot' },
  { left: '91.5%', delay: '0.8s', duration: '11.2s', size: 21, kind: 'crystal' },
  { left: '93.2%', delay: '3.2s', duration: '13s', size: 9, kind: 'snowdot' },
  { left: '94.8%', delay: '1.5s', duration: '10.4s', size: 19, kind: 'crystal' },
  { left: '96.5%', delay: '4.1s', duration: '12.8s', size: 8, kind: 'green' },
  { left: '98%', delay: '0.4s', duration: '11.5s', size: 22, kind: 'crystal' },
  { left: '92.4%', delay: '2.7s', duration: '12.2s', size: 8, kind: 'red' },
  { left: '95.8%', delay: '3.9s', duration: '10.8s', size: 9, kind: 'snowdot' },
] as const;

const FAIRY_LIGHTS = [
  { left: '4%', top: '76px', size: 11, color: '#dc2626', glow: 'rgba(220, 38, 38, 0.45)', delay: '0s', duration: '2.8s' },
  { left: '12%', top: '88px', size: 10, color: '#16a34a', glow: 'rgba(22, 163, 74, 0.45)', delay: '0.7s', duration: '3.3s' },
  { left: '88%', top: '84px', size: 10, color: '#16a34a', glow: 'rgba(22, 163, 74, 0.45)', delay: '1.2s', duration: '3.0s' },
  { left: '96%', top: '76px', size: 11, color: '#dc2626', glow: 'rgba(220, 38, 38, 0.45)', delay: '0.4s', duration: '3.2s' },
] as const;

function SnowflakeCrystalSvg({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      style={{ filter: 'drop-shadow(0 1px 4px rgba(15, 23, 42, 0.28))' }}
    >
      <g stroke="#2563eb" strokeOpacity="0.6" strokeWidth="3.1" strokeLinecap="round">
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
      className="snowfall-layer pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Subtle top festive glow strictly behind page content */}
      <div
        className="absolute inset-x-0 top-0 h-40 opacity-65"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 15% 0%, rgba(220, 38, 38, 0.12), transparent 70%), radial-gradient(ellipse 65% 55% at 85% 0%, rgba(22, 163, 74, 0.12), transparent 70%)',
        }}
      />

      {/* Side bokeh fairy lights kept clear of body typography */}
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
            boxShadow: `0 0 18px 5px ${orb.glow}`,
            animationDelay: orb.delay,
            animationDuration: orb.duration,
          }}
        />
      ))}

      {/* Snowfall crystals along the left & right window borders behind content */}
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
                boxShadow: '0 1px 6px rgba(37, 99, 235, 0.35)',
              }}
            />
          ) : flake.kind === 'green' ? (
            <span
              className="block rounded-full bg-[#16a34a]/75"
              style={{
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                boxShadow: '0 0 10px rgba(22, 163, 74, 0.6)',
              }}
            />
          ) : (
            <span
              className="block rounded-full bg-[#dc2626]/75"
              style={{
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                boxShadow: '0 0 10px rgba(220, 38, 38, 0.55)',
              }}
            />
          )}
        </span>
      ))}
    </div>
  );
}
