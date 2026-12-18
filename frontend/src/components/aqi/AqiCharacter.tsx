import { AnimatePresence, motion } from 'framer-motion';
import goodImg from '../../assets/characters/aqi-good.jpg';
import moderateImg from '../../assets/characters/aqi-moderate.jpg';
import sensitiveImg from '../../assets/characters/aqi-sensitive.jpg';
import unhealthyImg from '../../assets/characters/aqi-unhealthy.jpg';
import type { UsAqiCategory } from '../../types/api';
import type { AppTheme } from '../../utils/aqiLabels';
import { getAqiGaugeColor } from '../../utils/aqiLabels';

interface AqiCharacterProps {
  level: UsAqiCategory['level'];
  aqi: number | null;
  theme: AppTheme;
}

function getMoodCaption(level: UsAqiCategory['level'], isFestive: boolean): string {
  switch (level) {
    case 'good':
      return isFestive ? 'Merry & breathing crisp air!' : 'Yay! Fresh, joyful air!';
    case 'moderate':
      return isFestive ? 'Cozy & comfy holiday air' : 'Relaxed & comfortable outside';
    case 'sensitive':
      return 'Light mask recommended';
    case 'unhealthy':
      return 'Mask up! Keep outings brief';
    case 'very_unhealthy':
      return 'Heavy smog — N95 & indoors';
    case 'hazardous':
      return 'Severe air — stay protected indoors!';
    default:
      return 'Checking air mood...';
  }
}

function selectPortrait(level: UsAqiCategory['level']): string {
  switch (level) {
    case 'good':
      return goodImg;
    case 'moderate':
      return moderateImg;
    case 'sensitive':
      return sensitiveImg;
    case 'unhealthy':
    case 'very_unhealthy':
    case 'hazardous':
      return unhealthyImg;
    default:
      return moderateImg;
  }
}

export function AqiCharacter({ level, aqi, theme }: AqiCharacterProps) {
  const accentColor = getAqiGaugeColor(level);
  const isFestive = theme === 'festive';
  const portraitSrc = selectPortrait(level);
  const caption = getMoodCaption(level, isFestive);

  return (
    <div className="flex flex-col items-center text-center">
      <AnimatePresence mode="wait">
        <motion.div
          key={`${level}-${theme}`}
          initial={{ opacity: 0, scale: 0.9, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: -4 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="relative flex flex-col items-center pt-2"
        >
          <motion.div
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            className="relative"
          >
            {/* Outer atmospheric AQI glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2 rounded-full opacity-45 blur-md"
              style={{
                background: isFestive
                  ? `radial-gradient(circle, #dc2626 0%, ${accentColor} 55%, transparent 75%)`
                  : `radial-gradient(circle, ${accentColor} 0%, transparent 70%)`,
              }}
            />

            {/* Circular portrait medallion */}
            <div
              className="relative h-[124px] w-[124px] overflow-hidden rounded-full bg-[#101D2B] shadow-2xl ring-[3.5px] sm:h-[180px] sm:w-[180px]"
              style={{
                borderColor: isFestive ? '#22c55e' : accentColor,
                boxShadow: isFestive
                  ? '0 0 0 3px #16a34a, 0 0 24px rgba(220, 38, 38, 0.45)'
                  : `0 0 0 3px ${accentColor}, 0 12px 28px rgba(0, 0, 0, 0.35)`,
              }}
            >
              <img
                src={portraitSrc}
                alt={`Cute 3D cartoon character showing ${caption} for US AQI ${aqi ?? 'unavailable'}`}
                className="aspect-square h-full w-full object-cover object-top"
              />
            </div>

            {/* Festive Christmas wreath accent & mini Santa cap badge on medallion edge */}
            {isFestive && (
              <svg
                aria-hidden="true"
                width="64"
                height="58"
                viewBox="0 0 64 58"
                className="pointer-events-none absolute -right-2 -top-2 h-11 w-12 drop-shadow-md sm:-top-3 sm:h-[58px] sm:w-[64px]"
              >
                {/* Holly leaves */}
                <path d="M14 40 Q4 26 20 20 Q26 34 14 40 Z" fill="#15803D" />
                <path d="M22 44 Q18 28 34 26 Q34 40 22 44 Z" fill="#16A34A" />
                {/* Santa Hat ornament */}
                <g transform="translate(22, 2) rotate(14)">
                  <path d="M4 26 Q18 0 32 26 Z" fill="#DC2626" />
                  <path d="M25 11 Q36 14 34 24" fill="none" stroke="#DC2626" strokeWidth="6" strokeLinecap="round" />
                  <circle cx="35" cy="25" r="4.5" fill="#FFFFFF" />
                  <rect x="2" y="22" width="32" height="7" rx="3.5" fill="#FFFFFF" />
                </g>
                {/* Cranberries */}
                <circle cx="19" cy="36" r="3.4" fill="#DC2626" />
                <circle cx="24" cy="40" r="3.2" fill="#EF4444" />
                <circle cx="15" cy="41" r="2.8" fill="#B91C1C" />
              </svg>
            )}
          </motion.div>

          <span
            className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 ${
              isFestive
                ? 'bg-[#7f1d1d]/85 text-white ring-[#fca5a5]/50'
                : 'bg-white/10 text-slate-100 ring-white/15'
            }`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: accentColor }}
              aria-hidden="true"
            />
            {isFestive ? `🎄 ${caption}` : caption}
          </span>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
