import { AnimatePresence, motion } from 'framer-motion';
import type { UsAqiCategory } from '../../types/api';
import type { AppTheme } from '../../utils/aqiLabels';
import { getAqiGaugeColor } from '../../utils/aqiLabels';

interface AqiCharacterProps {
  level: UsAqiCategory['level'];
  aqi: number | null;
  theme: AppTheme;
}

function getMoodCaption(level: UsAqiCategory['level']): string {
  switch (level) {
    case 'good':
      return 'Happy & breathing fresh air!';
    case 'moderate':
      return 'Calm & comfortable outside';
    case 'sensitive':
      return 'Light mask for sensitive groups';
    case 'unhealthy':
      return 'Mask on! Keep outings short';
    case 'very_unhealthy':
      return 'Heavy smog — N95 & stay indoors';
    case 'hazardous':
      return 'Severe air — protect indoors!';
    default:
      return 'Checking air mood...';
  }
}

export function AqiCharacter({ level, aqi, theme }: AqiCharacterProps) {
  const accentColor = getAqiGaugeColor(level);
  const wearsLightMask = level === 'sensitive';
  const wearsN95 = level === 'unhealthy' || level === 'very_unhealthy' || level === 'hazardous';
  const wearsMask = wearsLightMask || wearsN95;
  const isSevere = level === 'very_unhealthy' || level === 'hazardous';
  const isHappy = level === 'good' || level === 'moderate';

  // Shirt color responds subtly to AQI mood
  const shirtColor =
    level === 'good'
      ? '#16A34A'
      : level === 'moderate'
        ? '#CA8A04'
        : level === 'sensitive'
          ? '#EA580C'
          : level === 'unhealthy'
            ? '#DC2626'
            : isSevere
              ? '#7E22CE'
              : '#475569';

  return (
    <div className="flex flex-col items-center text-center">
      <AnimatePresence mode="wait">
        <motion.div
          key={`${level}-${theme}`}
          initial={{ opacity: 0, scale: 0.9, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: -4 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="relative flex flex-col items-center"
        >
          <motion.svg
            width="176"
            height="192"
            viewBox="0 0 180 196"
            role="img"
            aria-label={`Cartoon character showing ${getMoodCaption(level)} for AQI ${aqi ?? 'unavailable'}`}
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            className="drop-shadow-md"
          >
            {/* Soft atmospheric halo behind character */}
            <circle
              cx="90"
              cy="98"
              r="76"
              fill={accentColor}
              fillOpacity="0.16"
              stroke={accentColor}
              strokeOpacity="0.35"
              strokeWidth="2"
            />

            {/* Good air sparkles OR polluted haze puffs */}
            {level === 'good' && (
              <g fill="#A8E6CF">
                <motion.circle
                  cx="28"
                  cy="52"
                  r="4"
                  animate={{ opacity: [0.4, 1, 0.4], scale: [0.9, 1.2, 0.9] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                <motion.circle
                  cx="154"
                  cy="46"
                  r="3.5"
                  animate={{ opacity: [0.5, 1, 0.5], scale: [1, 1.25, 1] }}
                  transition={{ duration: 2.4, repeat: Infinity }}
                />
                <path
                  d="M148 84 Q162 76 168 86 Q156 92 148 84 Z"
                  fill="#4ADE80"
                  opacity="0.9"
                />
              </g>
            )}

            {(wearsMask || isSevere) && (
              <g fill={isSevere ? '#C084FC' : '#FDBA74'} opacity="0.45">
                <motion.ellipse
                  cx="32"
                  cy="60"
                  rx="16"
                  ry="9"
                  animate={{ x: [0, 5, 0] }}
                  transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                />
                <motion.ellipse
                  cx="148"
                  cy="68"
                  rx="18"
                  ry="10"
                  animate={{ x: [0, -5, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                />
                {isSevere && (
                  <ellipse cx="142" cy="128" rx="20" ry="10" fill="#A855F7" opacity="0.35" />
                )}
              </g>
            )}

            {/* Shoulders & Shirt */}
            <path
              d="M42 174 C44 142 62 132 90 132 C118 132 136 142 138 174 Z"
              fill={shirtColor}
            />
            {/* Collar highlight */}
            <path
              d="M72 133 Q90 146 108 133"
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* Happy raised cheering arms when Good, or relaxed/cautious arms */}
            {level === 'good' ? (
              <g stroke="#F4C29F" strokeWidth="10" strokeLinecap="round" fill="none">
                <path d="M48 150 Q30 130 28 110" />
                <path d="M132 150 Q150 130 152 110" />
              </g>
            ) : (
              <g stroke="#F4C29F" strokeWidth="10" strokeLinecap="round" fill="none">
                <path d="M47 152 Q38 164 42 174" />
                <path d="M133 152 Q142 164 138 174" />
              </g>
            )}

            {/* Neck */}
            <rect x="80" y="116" width="20" height="20" rx="8" fill="#E8B28E" />

            {/* Ears */}
            <circle cx="50" cy="86" r="8" fill="#E8B28E" />
            <circle cx="130" cy="86" r="8" fill="#E8B28E" />

            {/* Head */}
            <circle cx="90" cy="84" r="40" fill="#F4C29F" />

            {/* Hair (unless covered by seasonal hat) */}
            <path
              d="M50 76 C50 44 130 44 130 76 C120 60 105 56 90 56 C72 56 60 62 50 76 Z"
              fill="#1E293B"
            />

            {/* Seasonal Winter Beanie OR Christmas Santa Hat */}
            {theme === 'christmas' && (
              <g>
                <path d="M48 64 Q90 12 132 64 Z" fill="#DC2626" />
                <path d="M116 34 Q142 42 140 62" fill="none" stroke="#DC2626" strokeWidth="12" strokeLinecap="round" />
                <circle cx="141" cy="64" r="8" fill="#FFFFFF" />
                <rect x="46" y="56" width="88" height="14" rx="7" fill="#FFFFFF" />
              </g>
            )}
            {theme === 'winter' && (
              <g>
                <path d="M50 64 C52 28 128 28 130 64 Z" fill="#0284C7" />
                <circle cx="90" cy="28" r="8" fill="#E0F2FE" />
                <rect x="47" y="54" width="86" height="13" rx="6.5" fill="#BAE6FD" />
              </g>
            )}

            {/* Eyes & Eyebrows */}
            {isHappy ? (
              <g>
                {level === 'good' ? (
                  <>
                    {/* Joyful curved smiling eyes */}
                    <path d="M68 81 Q74 74 80 81" fill="none" stroke="#1E293B" strokeWidth="3.2" strokeLinecap="round" />
                    <path d="M100 81 Q106 74 112 81" fill="none" stroke="#1E293B" strokeWidth="3.2" strokeLinecap="round" />
                  </>
                ) : (
                  <>
                    <circle cx="74" cy="80" r="4" fill="#1E293B" />
                    <circle cx="106" cy="80" r="4" fill="#1E293B" />
                    <circle cx="75.5" cy="78.5" r="1.2" fill="#FFFFFF" />
                    <circle cx="107.5" cy="78.5" r="1.2" fill="#FFFFFF" />
                  </>
                )}
                {/* Rosy happy cheeks */}
                <ellipse cx="64" cy="91" rx="6" ry="3.5" fill="#FB7185" opacity="0.45" />
                <ellipse cx="116" cy="91" rx="6" ry="3.5" fill="#FB7185" opacity="0.45" />
              </g>
            ) : (
              <g>
                {/* Concerned / alert eyebrows & eyes */}
                <path d="M66 72 L81 75" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
                <path d="M114 72 L99 75" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
                <circle cx="74" cy="81" r="4" fill="#1E293B" />
                <circle cx="106" cy="81" r="4" fill="#1E293B" />
                <circle cx="75.2" cy="79.5" r="1.2" fill="#FFFFFF" />
                <circle cx="107.2" cy="79.5" r="1.2" fill="#FFFFFF" />

                {/* Protective glasses in Very Unhealthy / Hazardous air */}
                {isSevere && (
                  <g fill="rgba(224,242,254,0.35)" stroke="#E2E8F0" strokeWidth="2.5">
                    <rect x="61" y="73" width="25" height="16" rx="5" />
                    <rect x="94" y="73" width="25" height="16" rx="5" />
                    <line x1="86" y1="80" x2="94" y2="80" />
                  </g>
                )}
              </g>
            )}

            {/* Mouth (when NOT wearing a mask) OR Mask */}
            {!wearsMask && (
              level === 'good' ? (
                <path
                  d="M75 96 Q90 112 105 96 Z"
                  fill="#DC2626"
                  stroke="#991B1B"
                  strokeWidth="1.5"
                />
              ) : level === 'moderate' ? (
                <path
                  d="M78 99 Q90 106 102 99"
                  fill="none"
                  stroke="#1E293B"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              ) : (
                <circle cx="90" cy="101" r="4" fill="#1E293B" />
              )
            )}

            {wearsLightMask && (
              <g>
                {/* Ear loops */}
                <path d="M53 88 L64 94" stroke="#E2E8F0" strokeWidth="2.2" />
                <path d="M127 88 L116 94" stroke="#E2E8F0" strokeWidth="2.2" />
                <path d="M53 96 L65 112" stroke="#E2E8F0" strokeWidth="2.2" />
                <path d="M127 96 L115 112" stroke="#E2E8F0" strokeWidth="2.2" />
                {/* Light blue medical mask */}
                <path
                  d="M64 92 Q90 86 116 92 L114 115 Q90 124 66 115 Z"
                  fill="#BAE6FD"
                  stroke="#0284C7"
                  strokeWidth="1.8"
                />
                <line x1="70" y1="101" x2="110" y2="101" stroke="#38BDF8" strokeWidth="1.2" />
                <line x1="71" y1="108" x2="109" y2="108" stroke="#38BDF8" strokeWidth="1.2" />
              </g>
            )}

            {wearsN95 && (
              <g>
                {/* Head straps */}
                <path d="M50 86 L62 94" stroke="#CBD5E1" strokeWidth="2.5" />
                <path d="M130 86 L118 94" stroke="#CBD5E1" strokeWidth="2.5" />
                <path d="M52 102 L65 113" stroke="#CBD5E1" strokeWidth="2.5" />
                <path d="M128 102 L115 113" stroke="#CBD5E1" strokeWidth="2.5" />
                {/* Cupped N95 respirator */}
                <path
                  d="M62 93 Q90 80 118 93 L114 117 Q90 128 66 117 Z"
                  fill="#F8FAFC"
                  stroke="#64748B"
                  strokeWidth="2"
                />
                {/* Nose bridge clip */}
                <path d="M81 88 Q90 84 99 88" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
                {/* Filter valve circle */}
                <circle cx="98" cy="105" r="6" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.5" />
                <line x1="94" y1="105" x2="102" y2="105" stroke="#64748B" strokeWidth="1.2" />
              </g>
            )}
          </motion.svg>

          <span
            className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-slate-100 ring-1 ring-white/15"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: accentColor }}
              aria-hidden="true"
            />
            {getMoodCaption(level)}
          </span>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
