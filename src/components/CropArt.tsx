import React from 'react';
import { CropId, HealthStatus, PremiumTier } from '../types/game';

interface CropArtProps {
  cropId: CropId;
  progress: number; // 0 to 1
  health: HealthStatus;
  premiumTier?: PremiumTier;
  isSleeping?: boolean;
  size?: number;
}

/**
 * Warm illustrated SVG artwork for each crop across growth stages, premium tiers & health states.
 */
export const CropArt: React.FC<CropArtProps> = ({
  cropId,
  progress,
  health,
  premiumTier = 0,
  isSleeping = false,
  size = 76,
}) => {
  const isWithered = health === 'withered';
  const isWilted = health === 'wilted';
  const stage = progress >= 1 ? 3 : progress >= 0.65 ? 2 : progress >= 0.25 ? 1 : 0;

  if (isWithered) {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" className="drop-shadow-sm">
        <ellipse cx="40" cy="68" rx="26" ry="7" fill="#5c4033" opacity="0.55" />
        <path
          d="M40 66 Q38 48 30 38 M40 66 Q44 50 52 42 M35 50 Q26 48 22 52 M46 53 Q55 50 58 55"
          stroke="#78583c"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
        <ellipse cx="26" cy="52" rx="5" ry="2.5" fill="#8b6b4a" transform="rotate(-25 26 52)" />
        <ellipse cx="55" cy="54" rx="5" ry="2.5" fill="#8b6b4a" transform="rotate(20 55 54)" />
      </svg>
    );
  }

  // Stage 0: Cute sprout
  if (stage === 0) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 80 80"
        className={`transition-transform duration-300 ${isWilted ? 'opacity-75 saturate-50 rotate-6' : ''}`}
      >
        <ellipse cx="40" cy="68" rx="22" ry="6" fill="#7c5032" opacity="0.4" />
        <path d="M40 66 L40 46" stroke="#4d9b4d" strokeWidth="4" strokeLinecap="round" />
        <path d="M40 49 Q26 38 24 47 Q28 55 40 52" fill="#65c466" stroke="#2f7a34" strokeWidth="2" />
        <path d="M40 48 Q54 36 56 46 Q52 54 40 51" fill="#7ad97a" stroke="#2f7a34" strokeWidth="2" />
        {isSleeping && (
          <text x="52" y="34" fontSize="12" fontWeight="bold" fill="#fde68a">
            Zzz
          </text>
        )}
      </svg>
    );
  }

  // Stage 1: Growing leafy plant
  if (stage === 1) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 80 80"
        className={`transition-transform duration-300 ${isWilted ? 'opacity-75 saturate-50 rotate-6' : ''}`}
      >
        <ellipse cx="40" cy="68" rx="25" ry="6.5" fill="#7c5032" opacity="0.4" />
        <path d="M40 66 L40 34" stroke="#3f8f43" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M40 54 Q20 42 18 53 Q24 62 40 57" fill="#52b758" stroke="#26692a" strokeWidth="2" />
        <path d="M40 52 Q60 40 62 51 Q56 60 40 55" fill="#68cc6d" stroke="#26692a" strokeWidth="2" />
        <path d="M40 40 Q25 25 27 37 Q32 45 40 42" fill="#78db7c" stroke="#26692a" strokeWidth="2" />
        <path d="M40 38 Q55 24 53 36 Q48 44 40 41" fill="#8ce88f" stroke="#26692a" strokeWidth="2" />
        {isSleeping && (
          <text x="53" y="26" fontSize="12" fontWeight="bold" fill="#fde68a">
            Zzz
          </text>
        )}
      </svg>
    );
  }

  const scale = stage === 2 ? 0.86 : 1;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      className={`drop-shadow-sm transition-transform duration-300 ${
        isWilted ? 'opacity-75 saturate-50 rotate-6' : ''
      }`}
    >
      <g transform={`translate(${40 * (1 - scale)}, ${66 * (1 - scale)}) scale(${scale})`}>
        {/* Premium Aura Backdrops */}
        {stage === 3 && premiumTier >= 2 && (
          <defs>
            <linearGradient id="cropRainbowRing" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f43f5e" />
              <stop offset="33%" stopColor="#facc15" />
              <stop offset="66%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#6366f1" />
            </linearGradient>
          </defs>
        )}
        {stage === 3 && premiumTier === 2 && (
          <circle cx="40" cy="44" r="30" fill="#fef08a" opacity="0.45" />
        )}
        {stage === 3 && premiumTier >= 3 && (
          <circle
            cx="40"
            cy="44"
            r="32"
            fill="#fef3c7"
            fillOpacity="0.32"
            stroke="url(#cropRainbowRing)"
            strokeWidth={premiumTier === 4 ? '3.5' : '2.5'}
            strokeDasharray="5 3"
          />
        )}

        <ellipse cx="40" cy="68" rx="26" ry="6.5" fill="#7c5032" opacity="0.4" />

        {cropId === 'radish' && (
          <>
            <path d="M40 36 Q26 16 22 28 Q26 36 37 38" fill="#4ade80" stroke="#15803d" strokeWidth="2" />
            <path d="M40 36 Q40 12 46 20 Q47 30 41 37" fill="#22c55e" stroke="#15803d" strokeWidth="2" />
            <path d="M40 36 Q55 16 58 28 Q54 36 43 38" fill="#4ade80" stroke="#15803d" strokeWidth="2" />
            <circle cx="40" cy="50" r="15" fill="#f43f5e" stroke="#9f1239" strokeWidth="2.5" />
            <path d="M32 58 Q40 70 48 58 Q40 65 32 58" fill="#fff1f2" />
            <ellipse cx="34" cy="45" rx="3.5" ry="5" fill="#fda4af" opacity="0.65" transform="rotate(-20 34 45)" />
          </>
        )}

        {cropId === 'komatsuna' && (
          <>
            <path d="M36 65 Q24 44 20 26 Q32 22 38 42" fill="#22c55e" stroke="#14532d" strokeWidth="2" />
            <path d="M44 65 Q56 44 60 26 Q48 22 42 42" fill="#22c55e" stroke="#14532d" strokeWidth="2" />
            <path d="M40 65 Q34 40 34 18 Q46 14 46 40 Z" fill="#4ade80" stroke="#14532d" strokeWidth="2" />
            <path d="M34 65 L46 65 L44 50 L36 50 Z" fill="#dcfce7" stroke="#16a34a" strokeWidth="1.5" />
          </>
        )}

        {cropId === 'mini_tomato' && (
          <>
            <path d="M40 66 L40 24" stroke="#15803d" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M40 44 Q24 34 24 46" stroke="#16a34a" strokeWidth="3" fill="none" />
            <path d="M40 36 Q56 26 56 38" stroke="#16a34a" strokeWidth="3" fill="none" />
            <circle cx="28" cy="50" r="9.5" fill="#ef4444" stroke="#991b1b" strokeWidth="2" />
            <circle cx="52" cy="44" r="9.5" fill="#ef4444" stroke="#991b1b" strokeWidth="2" />
            <circle cx="40" cy="30" r="8.5" fill="#f87171" stroke="#991b1b" strokeWidth="2" />
            <circle cx="25" cy="47" r="2.2" fill="#fecaca" />
            <circle cx="49" cy="41" r="2.2" fill="#fecaca" />
          </>
        )}

        {cropId === 'strawberry' && (
          <>
            <path d="M26 30 Q40 22 54 30 L40 36 Z" fill="#22c55e" stroke="#15803d" strokeWidth="2" />
            <path
              d="M25 35 C23 50 32 66 40 67 C48 66 57 50 55 35 C52 29 28 29 25 35 Z"
              fill="#f43f5e"
              stroke="#9f1239"
              strokeWidth="2.5"
            />
            {[
              [33, 41],
              [42, 40],
              [48, 43],
              [30, 50],
              [39, 51],
              [47, 52],
              [36, 59],
              [44, 59],
            ].map(([cx, cy], idx) => (
              <circle key={idx} cx={cx} cy={cy} r="1.5" fill="#fef08a" />
            ))}
          </>
        )}

        {cropId === 'corn' && (
          <>
            <path d="M30 65 Q18 46 24 28 Q34 38 35 60" fill="#22c55e" stroke="#15803d" strokeWidth="2" />
            <path d="M50 65 Q62 46 56 28 Q46 38 45 60" fill="#22c55e" stroke="#15803d" strokeWidth="2" />
            <ellipse cx="40" cy="42" rx="11" ry="20" fill="#facc15" stroke="#a16207" strokeWidth="2.5" />
            <path d="M33 34 H47 M31 42 H49 M33 50 H47 M40 24 V60" stroke="#ca8a04" strokeWidth="1.5" opacity="0.7" />
          </>
        )}

        {cropId === 'melon' && (
          <>
            <path d="M40 26 L40 16 M33 17 L47 17" stroke="#15803d" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="40" cy="46" r="19" fill="#86efac" stroke="#15803d" strokeWidth="2.5" />
            <path
              d="M27 36 Q40 44 53 36 M24 48 Q40 56 56 48 M32 29 Q36 46 30 61 M48 29 Q44 46 50 61"
              stroke="#dcfce7"
              strokeWidth="2"
              fill="none"
            />
          </>
        )}

        {cropId === 'golden_pumpkin' && (
          <>
            <path d="M40 28 Q42 18 48 16" stroke="#78350f" strokeWidth="4" strokeLinecap="round" fill="none" />
            <ellipse cx="29" cy="47" rx="11" ry="17" fill="#f59e0b" stroke="#92400e" strokeWidth="2.2" />
            <ellipse cx="51" cy="47" rx="11" ry="17" fill="#f59e0b" stroke="#92400e" strokeWidth="2.2" />
            <ellipse cx="40" cy="47" rx="12" ry="18" fill="#fbbf24" stroke="#92400e" strokeWidth="2.5" />
            <ellipse cx="36" cy="40" rx="3" ry="7" fill="#fef3c7" opacity="0.7" />
          </>
        )}

        {/* Cute eyes when ripe or sleeping */}
        {isSleeping ? (
          <>
            <path d="M33 48 Q35 50 37 48" stroke="#451a03" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <path d="M43 48 Q45 50 47 48" stroke="#451a03" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <text x="53" y="22" fontSize="12" fontWeight="bold" fill="#fde68a">
              Zzz
            </text>
          </>
        ) : stage === 3 ? (
          <>
            <circle cx="63" cy="22" r="3" fill="#fef08a" className="animate-ping" />
            <path d="M63 16 L64.5 20.5 L69 22 L64.5 23.5 L63 28 L61.5 23.5 L57 22 L61.5 20.5 Z" fill="#fde047" />
            {premiumTier >= 1 && (
              <path d="M16 24 L17.3 27.5 L21 28.8 L17.3 30 L16 33.5 L14.7 30 L11 28.8 L14.7 27.5 Z" fill="#fbbf24" />
            )}
            {premiumTier >= 3 && (
              <text x="64" y="60" fontSize="12" fontWeight="bold" fill="#ec4899">
                ♪
              </text>
            )}
            {premiumTier === 4 && (
              <g transform="translate(27, 2)">
                <path
                  d="M2 16 L5 5 L11 11 L13 2 L15 11 L21 5 L24 16 Z"
                  fill="#fbbf24"
                  stroke="#92400e"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <circle cx="13" cy="11.5" r="1.8" fill="#f43f5e" />
              </g>
            )}
          </>
        ) : null}
      </g>
    </svg>
  );
};
