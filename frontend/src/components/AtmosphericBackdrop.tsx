import { useEffect, useMemo, useState } from 'react';
import type { UsAqiCategory } from '../types/api';
import type { ScreenTab } from './Navbar';

interface AtmosphericBackdropProps {
  lat: number;
  lon: number;
  windSpeed: number | null;
  windDirection: number | null;
  aqiLevel: UsAqiCategory['level'];
  activeTab: ScreenTab;
  theme: 'dark' | 'light';
}

interface PaletteTokens {
  line: string;
  dot: string;
  wash: string;
}

function getPatternPalette(level: UsAqiCategory['level'], theme: 'dark' | 'light'): PaletteTokens {
  if (theme === 'light') {
    switch (level) {
      case 'good':
        return { line: '#14534A', dot: '#1D7A46', wash: '#DCECE6' };
      case 'moderate':
        return { line: '#2C5E53', dot: '#9A6700', wash: '#ECE8D8' };
      case 'sensitive':
        return { line: '#7C4B1E', dot: '#C45512', wash: '#EFE4D6' };
      case 'unhealthy':
      case 'very_unhealthy':
      case 'hazardous':
        return { line: '#6E3232', dot: '#9B2C2C', wash: '#EDE0DF' };
      default:
        return { line: '#3E524E', dot: '#5A6065', wash: '#E6E4DC' };
    }
  }

  switch (level) {
    case 'good':
      return { line: '#38BDF8', dot: '#2DD4BF', wash: '#163D5E' };
    case 'moderate':
      return { line: '#4FA8D6', dot: '#60A5FA', wash: '#1A365D' };
    case 'sensitive':
      return { line: '#6B9CC8', dot: '#F59E0B', wash: '#1E3354' };
    case 'unhealthy':
    case 'very_unhealthy':
    case 'hazardous':
      return { line: '#5D8BBF', dot: '#93C5FD', wash: '#1E2D52' };
    default:
      return { line: '#4D88B8', dot: '#7DD3FC', wash: '#163357' };
  }
}

export function AtmosphericBackdrop({
  lat,
  lon,
  windSpeed,
  windDirection,
  aqiLevel,
  activeTab,
  theme,
}: AtmosphericBackdropProps) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    function handlePointerMove(e: PointerEvent) {
      const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 14;
      const ny = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 10;
      setOffset({ x: Number(nx.toFixed(2)), y: Number(ny.toFixed(2)) });
    }
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [reducedMotion]);

  const palette = useMemo(() => getPatternPalette(aqiLevel, theme), [aqiLevel, theme]);

  const { curves, rotationDeg, gridSpacing } = useMemo(() => {
    const speed = windSpeed ?? 6;
    const bearing = windDirection ?? 120;
    const geoSeed = (Math.abs(lat) * 7.3 + Math.abs(lon) * 3.1) % (Math.PI * 2);
    const tabPhase =
      activeTab === 'best-window'
        ? 0
        : activeTab === 'dashboard'
          ? 0.9
          : activeTab === 'forecast'
            ? 1.8
            : 2.7;

    const tilt = ((bearing % 180) - 90) * 0.12;
    const amplitude = Math.min(34, Math.max(12, 10 + speed * 1.1));
    const spacing = Math.max(24, Math.min(38, 34 - Math.round(speed * 0.4)));

    const lineCount = 11;
    const width = 1440;
    const height = 900;
    const generated: Array<{ d: string; opacity: number; dashed: boolean }> = [];

    for (let i = 0; i < lineCount; i++) {
      const baseY = 60 + i * (height / (lineCount - 1));
      const phase = geoSeed + tabPhase + i * 0.48;
      const amp = amplitude * (0.75 + 0.35 * Math.sin(phase));

      const x0 = -80;
      const x1 = width * 0.28;
      const x2 = width * 0.68;
      const x3 = width + 80;

      const y0 = baseY + Math.sin(phase) * amp;
      const cy1 = baseY - Math.cos(phase + 0.8) * amp * 1.3;
      const cy2 = baseY + Math.sin(phase + 1.9) * amp * 1.3;
      const y3 = baseY + Math.cos(phase + 2.6) * amp;

      const d = `M ${x0} ${y0.toFixed(1)} C ${x1.toFixed(1)} ${cy1.toFixed(1)}, ${x2.toFixed(1)} ${cy2.toFixed(1)}, ${x3} ${y3.toFixed(1)}`;
      generated.push({
        d,
        opacity: i % 3 === 0 ? (theme === 'dark' ? 0.24 : 0.16) : theme === 'dark' ? 0.13 : 0.09,
        dashed: i % 4 === 2,
      });
    }

    return {
      curves: generated,
      rotationDeg: Number(tilt.toFixed(2)),
      gridSpacing: spacing,
    };
  }, [lat, lon, windSpeed, windDirection, activeTab, theme]);

  const patternId = `dot-grid-${theme}-${gridSpacing}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <div
        className="absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full opacity-60 blur-3xl transition-colors duration-700"
        style={{
          backgroundColor: palette.wash,
          transform: `translate3d(${offset.x * -0.6}px, ${offset.y * -0.6}px, 0)`,
        }}
      />

      <svg
        className="h-full w-full transition-transform duration-500 ease-out"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        style={{
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0) rotate(${rotationDeg}deg) scale(1.06)`,
        }}
      >
        <defs>
          <pattern
            id={patternId}
            width={gridSpacing}
            height={gridSpacing}
            patternUnits="userSpaceOnUse"
          >
            <circle
              cx="1.5"
              cy="1.5"
              r="1.15"
              fill={palette.dot}
              fillOpacity={theme === 'dark' ? '0.24' : '0.16'}
            />
          </pattern>
        </defs>

        <rect width="1440" height="900" fill={`url(#${patternId})`} />

        <g fill="none" stroke={palette.line} strokeWidth="1.25">
          {curves.map((curve, idx) => (
            <path
              key={idx}
              d={curve.d}
              strokeOpacity={curve.opacity}
              strokeDasharray={curve.dashed ? '6 8' : undefined}
              className="transition-all duration-700"
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
