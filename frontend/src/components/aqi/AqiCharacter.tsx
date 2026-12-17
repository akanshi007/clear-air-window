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
      return 'Yay! Crisp, joyful fresh air!';
    case 'moderate':
      return 'Comfy & gentle outside';
    case 'sensitive':
      return 'Cozy light mask recommended';
    case 'unhealthy':
      return 'Mask up! Keep outings brief';
    case 'very_unhealthy':
      return 'Heavy smog — N95 & cozy indoors';
    case 'hazardous':
      return 'Severe air — stay safe indoors!';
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
  const isFestive = theme === 'festive';

  const sweaterColor = isFestive
    ? '#15803D'
    : level === 'good'
      ? '#10B981'
      : level === 'moderate'
        ? '#EAB308'
        : level === 'sensitive'
          ? '#F97316'
          : level === 'unhealthy'
            ? '#EF4444'
            : isSevere
              ? '#9333EA'
              : '#475569';

  const sweaterTrim = isFestive ? '#DC2626' : 'rgba(255,255,255,0.48)';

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
            width="186"
            height="198"
            viewBox="0 0 190 202"
            role="img"
            aria-label={`Cute cartoon character showing ${getMoodCaption(level)} for US AQI ${aqi ?? 'unavailable'}`}
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
            className="drop-shadow-lg"
          >
            {/* Atmospheric outer glow halo */}
            <circle
              cx="95"
              cy="102"
              r="80"
              fill={accentColor}
              fillOpacity="0.16"
              stroke={accentColor}
              strokeOpacity="0.38"
              strokeWidth="2.2"
            />
            <circle
              cx="95"
              cy="102"
              r="68"
              fill={accentColor}
              fillOpacity="0.08"
            />

            {/* Floating celebratory sparkles / leaves when air is clean or moderate */}
            {isHappy && (
              <g>
                <motion.path
                  d="M27 54 L29 60 L35 62 L29 64 L27 70 L25 64 L19 62 L25 60 Z"
                  fill="#A8E6CF"
                  animate={{ opacity: [0.45, 1, 0.45], scale: [0.85, 1.15, 0.85] }}
                  transition={{ duration: 2.2, repeat: Infinity }}
                />
                <motion.path
                  d="M161 44 L163 49 L168 51 L163 53 L161 58 L159 53 L154 51 L159 49 Z"
                  fill="#FDE68A"
                  animate={{ opacity: [0.5, 1, 0.5], scale: [0.9, 1.2, 0.9] }}
                  transition={{ duration: 2.6, repeat: Infinity }}
                />
                {level === 'good' && (
                  <>
                    <path
                      d="M153 88 Q167 78 174 89 Q161 96 153 88 Z"
                      fill="#4ADE80"
                      opacity="0.92"
                    />
                    <circle cx="34" cy="95" r="3" fill="#FDA4AF" opacity="0.85" />
                  </>
                )}
              </g>
            )}

            {/* Drifting smog clouds when elevated / unhealthy */}
            {(wearsMask || isSevere) && (
              <g fill={isSevere ? '#C084FC' : '#FDBA74'} opacity="0.46">
                <motion.ellipse
                  cx="32"
                  cy="62"
                  rx="17"
                  ry="9.5"
                  animate={{ x: [0, 5, 0] }}
                  transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                />
                <motion.ellipse
                  cx="158"
                  cy="70"
                  rx="19"
                  ry="10.5"
                  animate={{ x: [0, -5, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                />
                {isSevere && (
                  <ellipse cx="149" cy="134" rx="20" ry="10" fill="#A855F7" opacity="0.34" />
                )}
              </g>
            )}

            {/* Back hair depth */}
            <ellipse cx="95" cy="84" rx="46" ry="43" fill="#1E293B" />

            {/* Cozy sweater torso */}
            <path
              d="M44 180 C46 144 64 134 95 134 C126 134 144 144 146 180 Z"
              fill={sweaterColor}
            />
            {/* Sweater collar & cozy chest heart/leaf badge */}
            <path
              d="M75 135 Q95 149 115 135"
              fill="none"
              stroke={sweaterTrim}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle cx="114" cy="158" r="5" fill="#FFFFFF" fillOpacity="0.22" />

            {/* Cute raised waving hands (Good), chill wave (Moderate), or cozy tucked arms */}
            {level === 'good' ? (
              <g>
                <g stroke="#F8C8A8" strokeWidth="11" strokeLinecap="round" fill="none">
                  <path d="M51 154 Q30 132 28 110" />
                  <path d="M139 154 Q160 132 162 110" />
                </g>
                <circle cx="28" cy="108" r="6" fill={isFestive ? '#DC2626' : '#F8C8A8'} />
                <circle cx="162" cy="108" r="6" fill={isFestive ? '#DC2626' : '#F8C8A8'} />
              </g>
            ) : (
              <g stroke="#F8C8A8" strokeWidth="11" strokeLinecap="round" fill="none">
                <path d="M50 156 Q40 168 45 178" />
                <path d="M140 156 Q150 168 145 178" />
              </g>
            )}

            {/* Cozy Winter + Christmas scarf */}
            {isFestive && (
              <g>
                <rect x="67" y="124" width="56" height="14" rx="7" fill="#DC2626" />
                <rect x="77" y="124" width="8" height="14" fill="#FFFFFF" opacity="0.85" />
                <rect x="103" y="124" width="8" height="14" fill="#FFFFFF" opacity="0.85" />
                <path d="M104 134 L116 164 L103 167 L95 137 Z" fill="#B91C1C" />
                <line x1="103" y1="167" x2="103" y2="173" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="109" y1="166" x2="109" y2="172" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="115" y1="164" x2="115" y2="170" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
              </g>
            )}

            {/* Neck */}
            <rect x="85" y="118" width="20" height="18" rx="9" fill="#EBB490" />

            {/* Ears with soft inner tint */}
            <circle cx="51" cy="88" r="8.5" fill="#F8C8A8" />
            <circle cx="52" cy="88" r="4" fill="#E89E7C" opacity="0.55" />
            <circle cx="139" cy="88" r="8.5" fill="#F8C8A8" />
            <circle cx="138" cy="88" r="4" fill="#E89E7C" opacity="0.55" />

            {/* Soft rounded chibi head */}
            <ellipse cx="95" cy="85" rx="43" ry="40" fill="#FBD1B3" />

            {/* Cute swept bangs hair */}
            <path
              d="M52 77 C52 44 138 44 138 77 C126 57 109 53 95 59 C80 53 64 59 52 77 Z"
              fill="#1E293B"
            />

            {/* Combined Winter + Christmas Santa/Frost Beanie when in festive theme */}
            {isFestive && (
              <g>
                <path d="M51 64 Q95 10 139 64 Z" fill="#DC2626" />
                <path
                  d="M122 33 Q149 41 147 63"
                  fill="none"
                  stroke="#DC2626"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <circle cx="148" cy="65" r="8.5" fill="#FFFFFF" />
                <rect x="48" y="54" width="94" height="15" rx="7.5" fill="#FFFFFF" />
                {/* Holly berry & pine accent on cuff */}
                <path d="M62 60 Q68 54 73 61 Q66 64 62 60 Z" fill="#15803D" />
                <circle cx="71" cy="61" r="2.6" fill="#DC2626" />
              </g>
            )}

            {/* Eyes, eyelashes, and blush */}
            {isHappy ? (
              <g>
                {level === 'good' ? (
                  <>
                    {/* Sparkly joyful arched eyes */}
                    <path d="M70 83 Q77 74 84 83" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
                    <path d="M106 83 Q113 74 120 83" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
                  </>
                ) : (
                  <>
                    {/* Glossy kawaii eyes */}
                    <circle cx="77" cy="82" r="5.5" fill="#1E293B" />
                    <circle cx="113" cy="82" r="5.5" fill="#1E293B" />
                    <circle cx="79" cy="80" r="2" fill="#FFFFFF" />
                    <circle cx="115" cy="80" r="2" fill="#FFFFFF" />
                    <circle cx="75.5" cy="84" r="1" fill="#FFFFFF" />
                    <circle cx="111.5" cy="84" r="1" fill="#FFFFFF" />
                  </>
                )}
                {/* Soft rose cheeks + tiny cute freckles */}
                <ellipse cx="64" cy="93" rx="7.5" ry="4" fill="#FB7185" opacity="0.52" />
                <ellipse cx="126" cy="93" rx="7.5" ry="4" fill="#FB7185" opacity="0.52" />
                <circle cx="62" cy="92" r="0.8" fill="#E11D48" opacity="0.45" />
                <circle cx="67" cy="94" r="0.8" fill="#E11D48" opacity="0.45" />
                <circle cx="123" cy="94" r="0.8" fill="#E11D48" opacity="0.45" />
                <circle cx="128" cy="92" r="0.8" fill="#E11D48" opacity="0.45" />
              </g>
            ) : (
              <g>
                {/* Gentle worried eyebrows & shiny puppy eyes */}
                <path d="M68 72 L84 75" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
                <path d="M122 72 L106 75" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
                <circle cx="77" cy="83" r="5.2" fill="#1E293B" />
                <circle cx="113" cy="83" r="5.2" fill="#1E293B" />
                <circle cx="79" cy="81" r="1.9" fill="#FFFFFF" />
                <circle cx="115" cy="81" r="1.9" fill="#FFFFFF" />
                <ellipse cx="64" cy="93" rx="6.5" ry="3.5" fill="#FB7185" opacity="0.35" />
                <ellipse cx="126" cy="93" rx="6.5" ry="3.5" fill="#FB7185" opacity="0.35" />

                {/* Clear protective glasses in Very Unhealthy / Hazardous air */}
                {isSevere && (
                  <g fill="rgba(224,242,254,0.36)" stroke="#F1F5F9" strokeWidth="2.5">
                    <rect x="62" y="74" width="29" height="18" rx="6" />
                    <rect x="99" y="74" width="29" height="18" rx="6" />
                    <line x1="91" y1="82" x2="99" y2="82" />
                    <line x1="67" y1="78" x2="73" y2="78" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="104" y1="78" x2="110" y2="78" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
                  </g>
                )}
              </g>
            )}

            {/* Cute Mouth when NOT wearing a mask */}
            {!wearsMask && (
              level === 'good' ? (
                <g>
                  <path
                    d="M79 98 Q95 116 111 98 Z"
                    fill="#E11D48"
                    stroke="#9F1239"
                    strokeWidth="1.5"
                  />
                  <ellipse cx="95" cy="106" rx="7" ry="3.5" fill="#FDA4AF" />
                </g>
              ) : level === 'moderate' ? (
                <path
                  d="M82 100 Q95 109 108 100"
                  fill="none"
                  stroke="#1E293B"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              ) : (
                <circle cx="95" cy="102" r="4" fill="#1E293B" />
              )
            )}

            {/* Cute Pastel Pleated Mask (Sensitive Groups: 101-150) */}
            {wearsLightMask && (
              <g>
                <path d="M54 90 L67 96" stroke="#E2E8F0" strokeWidth="2.4" />
                <path d="M136 90 L123 96" stroke="#E2E8F0" strokeWidth="2.4" />
                <path d="M55 98 L68 115" stroke="#E2E8F0" strokeWidth="2.4" />
                <path d="M135 98 L122 115" stroke="#E2E8F0" strokeWidth="2.4" />
                <path
                  d="M66 94 Q95 87 124 94 L121 118 Q95 127 69 118 Z"
                  fill="#BAE6FD"
                  stroke="#0284C7"
                  strokeWidth="1.9"
                />
                <line x1="74" y1="103" x2="116" y2="103" stroke="#38BDF8" strokeWidth="1.3" />
                <line x1="75" y1="110" x2="115" y2="110" stroke="#38BDF8" strokeWidth="1.3" />
                {/* Cute tiny green sprout emblem on mask */}
                <circle cx="111" cy="107" r="3" fill="#22C55E" opacity="0.85" />
              </g>
            )}

            {/* Cushioned N95 Respirator (Unhealthy / Severe / Hazardous) */}
            {wearsN95 && (
              <g>
                <path d="M52 88 L65 96" stroke="#E2E8F0" strokeWidth="2.6" />
                <path d="M138 88 L125 96" stroke="#E2E8F0" strokeWidth="2.6" />
                <path d="M54 104 L68 116" stroke="#E2E8F0" strokeWidth="2.6" />
                <path d="M136 104 L122 116" stroke="#E2E8F0" strokeWidth="2.6" />
                <path
                  d="M64 94 Q95 81 126 94 L121 120 Q95 131 69 120 Z"
                  fill="#F8FAFC"
                  stroke="#64748B"
                  strokeWidth="2.1"
                />
                <path d="M85 89 Q95 85 105 89" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
                <circle cx="104" cy="107" r="6.5" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.5" />
                <line x1="100" y1="107" x2="108" y2="107" stroke="#64748B" strokeWidth="1.3" />
              </g>
            )}
          </motion.svg>

          <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-slate-100 ring-1 ring-white/15">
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
