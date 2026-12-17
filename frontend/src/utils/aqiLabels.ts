import type { UsAqiCategory } from '../types/api';

export interface AqiBadgeStyle {
  bg: string;
  text: string;
  border: string;
  dot: string;
}

export type AppTheme = 'light' | 'christmas' | 'dark';

export function getAqiBadgeStyle(
  level: UsAqiCategory['level'],
  theme: AppTheme = 'light'
): AqiBadgeStyle {
  if (theme === 'light' || theme === 'christmas') {
    switch (level) {
      case 'good':
        return { bg: 'bg-[#EAF4EE]', text: 'text-[#144D2E]', border: 'border-[#B6DBC4]', dot: 'bg-[#1D7A46]' };
      case 'moderate':
        return { bg: 'bg-[#FBF5E4]', text: 'text-[#6E4D00]', border: 'border-[#E6D19A]', dot: 'bg-[#B37E00]' };
      case 'sensitive':
        return { bg: 'bg-[#FDF0E6]', text: 'text-[#7C3409]', border: 'border-[#ECC1A1]', dot: 'bg-[#C45512]' };
      case 'unhealthy':
        return { bg: 'bg-[#FCEBEB]', text: 'text-[#7D1D1D]', border: 'border-[#E8B7B7]', dot: 'bg-[#B92B2B]' };
      case 'very_unhealthy':
        return { bg: 'bg-[#F5EBF6]', text: 'text-[#5B1C63]', border: 'border-[#D9B6DF]', dot: 'bg-[#822B8D]' };
      case 'hazardous':
        return { bg: 'bg-[#F5E1E4]', text: 'text-[#5A111D]', border: 'border-[#D89BA4]', dot: 'bg-[#7A1626]' };
      default:
        return { bg: 'bg-[#F0EFEA]', text: 'text-[#42474A]', border: 'border-[#D8D5CD]', dot: 'bg-[#6B7175]' };
    }
  }

  switch (level) {
    case 'good':
      return { bg: 'bg-[#10291F]', text: 'text-[#6EE7B7]', border: 'border-[#1F543E]', dot: 'bg-[#34D399]' };
    case 'moderate':
      return { bg: 'bg-[#2A2210]', text: 'text-[#FCD34D]', border: 'border-[#57451A]', dot: 'bg-[#FBBF24]' };
    case 'sensitive':
      return { bg: 'bg-[#2E1C10]', text: 'text-[#FDBA74]', border: 'border-[#5E371B]', dot: 'bg-[#FB923C]' };
    case 'unhealthy':
      return { bg: 'bg-[#311518]', text: 'text-[#FCA5A5]', border: 'border-[#63262C]', dot: 'bg-[#F87171]' };
    case 'very_unhealthy':
      return { bg: 'bg-[#2B1730]', text: 'text-[#E9B8F2]', border: 'border-[#572B61]', dot: 'bg-[#D98CE8]' };
    case 'hazardous':
      return { bg: 'bg-[#341118]', text: 'text-[#FDA4AF]', border: 'border-[#6E202E]', dot: 'bg-[#FB7185]' };
    default:
      return { bg: 'bg-[#1B2228]', text: 'text-[#93A0A7]', border: 'border-[#34414A]', dot: 'bg-[#6E7B82]' };
  }
}

export function describePm25Relative(pm25: number | null): string {
  if (pm25 === null) return 'Unavailable';
  if (pm25 <= 15) return 'Low relative PM2.5';
  if (pm25 <= 35) return 'Moderate PM2.5';
  if (pm25 <= 60) return 'Elevated PM2.5';
  if (pm25 <= 120) return 'High PM2.5';
  return 'Very high PM2.5';
}
