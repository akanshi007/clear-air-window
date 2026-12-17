const CRYSTAL_FLAKES = [
  { left: '4%', delay: '0s', duration: '12s', size: 16, kind: 'crystal' },
  { left: '10%', delay: '2.8s', duration: '15s', size: 7, kind: 'orb' },
  { left: '16%', delay: '1.1s', duration: '11s', size: 13, kind: 'crystal' },
  { left: '22%', delay: '4.4s', duration: '14s', size: 5, kind: 'orb' },
  { left: '28%', delay: '0.7s', duration: '16s', size: 18, kind: 'crystal' },
  { left: '34%', delay: '3.5s', duration: '12.5s', size: 6, kind: 'orb' },
  { left: '40%', delay: '5.2s', duration: '13.5s', size: 14, kind: 'crystal' },
  { left: '47%', delay: '1.6s', duration: '15.5s', size: 8, kind: 'orb' },
  { left: '53%', delay: '3.1s', duration: '11.5s', size: 15, kind: 'crystal' },
  { left: '59%', delay: '0.4s', duration: '14.5s', size: 6, kind: 'orb' },
  { left: '66%', delay: '2.4s', duration: '12.8s', size: 17, kind: 'crystal' },
  { left: '72%', delay: '4.9s', duration: '16s', size: 5, kind: 'orb' },
  { left: '78%', delay: '1.3s', duration: '13s', size: 14, kind: 'crystal' },
  { left: '84%', delay: '3.9s', duration: '14.2s', size: 8, kind: 'orb' },
  { left: '90%', delay: '0.9s', duration: '12s', size: 15, kind: 'crystal' },
  { left: '96%', delay: '2.9s', duration: '15s', size: 6, kind: 'orb' },
] as const;

const FAIRY_LIGHTS = [
  { left: '8%', top: '76px', size: 10, color: '#fbbf24', glow: 'rgba(251, 191, 36, 0.55)', delay: '0s', duration: '3.2s' },
  { left: '20%', top: '86px', size: 12, color: '#bae6fd', glow: 'rgba(125, 211, 252, 0.5)', delay: '0.8s', duration: '3.8s' },
  { left: '34%', top: '74px', size: 9, color: '#fde68a', glow: 'rgba(253, 230, 138, 0.6)', delay: '1.4s', duration: '3.4s' },
  { left: '50%', top: '88px', size: 11, color: '#86efac', glow: 'rgba(134, 239, 172, 0.45)', delay: '0.4s', duration: '4.0s' },
  { left: '66%', top: '76px', size: 10, color: '#fca5a5', glow: 'rgba(252, 165, 165, 0.48)', delay: '1.9s', duration: '3.6s' },
  { left: '81%', top: '86px', size: 12, color: '#fbbf24', glow: 'rgba(251, 191, 36, 0.55)', delay: '0.6s', duration: '3.3s' },
  { left: '93%', top: '78px', size: 9, color: '#bae6fd', glow: 'rgba(186, 230, 253, 0.55)', delay: '1.2s', duration: '3.9s' },
] as const;

function SnowflakeCrystalSvg({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="rgba(224, 242, 254, 0.9)"
      strokeWidth="1.7"
      strokeLinecap="round"
      style={{ filter: 'drop-shadow(0 0 4px rgba(14, 165, 233, 0.35))' }}
    >
      <line x1="12" y1="2" x2="12" y2="22" />
      <line x1="3.34" y1="7" x2="20.66" y2="17" />
      <line x1="20.66" y1="7" x2="3.34" y2="17" />
      <path d="M9.5 4.5 L12 7 L14.5 4.5" />
      <path d="M9.5 19.5 L12 17 L14.5 19.5" />
    </svg>
  );
}

export function SnowfallOverlay() {
  return (
    <div
      aria-hidden="true"
      className="snowfall-layer pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Subtle atmospheric dusk bokeh light wash */}
      <div
        className="absolute inset-x-0 top-0 h-56 opacity-65"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(251, 191, 36, 0.12), rgba(56, 189, 248, 0.06) 55%, transparent 100%)',
        }}
      />

      {/* Soft defocused fairy-light bokeh glints */}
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
            boxShadow: `0 0 18px 6px ${orb.glow}`,
            animationDelay: orb.delay,
            animationDuration: orb.duration,
          }}
        />
      ))}

      {/* Multi-depth drifting snowflakes */}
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
          ) : (
            <span
              className="block rounded-full bg-white/85"
              style={{
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                boxShadow: '0 0 8px rgba(186, 230, 253, 0.9)',
              }}
            />
          )}
        </span>
      ))}
    </div>
  );
}
