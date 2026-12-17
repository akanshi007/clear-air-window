import type { UsAqiCategory } from '../types/api';

export type AppTheme = 'light' | 'winter' | 'christmas' | 'dark';

export interface AqiBadgeStyle {
  bg: string;
  text: string;
  border: string;
  dot: string;
  gaugeHex: string;
}

export function getAqiGaugeColor(level: UsAqiCategory['level']): string {
  switch (level) {
    case 'good':
      return '#22C55E';
    case 'moderate':
      return '#EAB308';
    case 'sensitive':
      return '#F97316';
    case 'unhealthy':
      return '#EF4444';
    case 'very_unhealthy':
      return '#A855F7';
    case 'hazardous':
      return '#7F1D1D';
    default:
      return '#64748B';
  }
}

export function getAqiBadgeStyle(
  level: UsAqiCategory['level'],
  theme: AppTheme = 'light'
): AqiBadgeStyle {
  const gaugeHex = getAqiGaugeColor(level);

  if (theme !== 'dark') {
    switch (level) {
      case 'good':
        return { bg: 'bg-[#EAF8EE]', text: 'text-[#15803D]', border: 'border-[#BBF7D0]', dot: 'bg-[#22C55E]', gaugeHex };
      case 'moderate':
        return { bg: 'bg-[#FEF9C3]', text: 'text-[#854D0E]', border: 'border-[#FDE047]', dot: 'bg-[#EAB308]', gaugeHex };
      case 'sensitive':
        return { bg: 'bg-[#FFEDD5]', text: 'text-[#9A3412]', border: 'border-[#FDBA74]', dot: 'bg-[#F97316]', gaugeHex };
      case 'unhealthy':
        return { bg: 'bg-[#FEE2E2]', text: 'text-[#991B1B]', border: 'border-[#FCA5A5]', dot: 'bg-[#EF4444]', gaugeHex };
      case 'very_unhealthy':
        return { bg: 'bg-[#F3E8FF]', text: 'text-[#6B21A8]', border: 'border-[#D8B4FE]', dot: 'bg-[#A855F7]', gaugeHex };
      case 'hazardous':
        return { bg: 'bg-[#FFE4E6]', text: 'text-[#7F1D1D]', border: 'border-[#FDA4AF]', dot: 'bg-[#7F1D1D]', gaugeHex };
      default:
        return { bg: 'bg-[#F1F5F9]', text: 'text-[#475569]', border: 'border-[#CBD5E1]', dot: 'bg-[#64748B]', gaugeHex };
    }
  }

  switch (level) {
    case 'good':
      return { bg: 'bg-[#052E16]', text: 'text-[#86EFAC]', border: 'border-[#166534]', dot: 'bg-[#22C55E]', gaugeHex };
    case 'moderate':
      return { bg: 'bg-[#2A2006]', text: 'text-[#FDE047]', border: 'border-[#713F12]', dot: 'bg-[#EAB308]', gaugeHex };
    case 'sensitive':
      return { bg: 'bg-[#2E1706]', text: 'text-[#FDBA74]', border: 'border-[#7C2D12]', dot: 'bg-[#F97316]', gaugeHex };
    case 'unhealthy':
      return { bg: 'bg-[#350B0B]', text: 'text-[#FCA5A5]', border: 'border-[#7F1D1D]', dot: 'bg-[#EF4444]', gaugeHex };
    case 'very_unhealthy':
      return { bg: 'bg-[#2B103D]', text: 'text-[#D8B4FE]', border: 'border-[#6B21A8]', dot: 'bg-[#A855F7]', gaugeHex };
    case 'hazardous':
      return { bg: 'bg-[#3B0810]', text: 'text-[#FDA4AF]', border: 'border-[#7F1D1D]', dot: 'bg-[#991B1B]', gaugeHex };
    default:
      return { bg: 'bg-[#1E293B]', text: 'text-[#CBD5E1]', border: 'border-[#475569]', dot: 'bg-[#64748B]', gaugeHex };
  }
}

export function describePm25Relative(pm25: number | null): string {
  if (pm25 === null) return 'Unavailable';
  if (pm25 <= 15) return 'Low concentration';
  if (pm25 <= 35) return 'Moderate concentration';
  if (pm25 <= 60) return 'Elevated particles';
  if (pm25 <= 120) return 'High concentration';
  return 'Very high concentration';
}
