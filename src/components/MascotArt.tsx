import React from 'react';
import { OUTFIT_MAP } from '../data/houseCatalog';
import { PinomaruOutfit } from '../types/game';

export type MascotMood = 'normal' | 'happy' | 'excited' | 'worried' | 'sleeping';

interface MascotArtProps {
  stage: number; // 1..8
  mood?: MascotMood;
  size?: number;
  bouncing?: boolean;
  outfit?: PinomaruOutfit;
}

/**
 * Adorable original yurukyara "Pinomaru" across 8 evolution stages (Lv.1 -> Lv.100),
 * with optional dress-up outfit overlays!
 */
export const MascotArt: React.FC<MascotArtProps> = ({
  stage,
  mood = 'normal',
  size = 92,
  bouncing = false,
  outfit,
}) => {
  const isSleeping = mood === 'sleeping';
  const isExcited = mood === 'excited';
  const isHappy = mood === 'happy';
  const isWorried = mood === 'worried';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 110 110"
      className={`select-none drop-shadow-sm transition-transform duration-150 ${
        bouncing ? '-translate-y-2 scale-105' : ''
      }`}
    >
      {/* Stage 8: Rainbow Musical Halo & Wings */}
      {stage >= 8 && (
        <g>
          <circle
            cx="55"
            cy="56"
            r="46"
            fill="none"
            stroke="url(#pinoRainbow)"
            strokeWidth="4"
            strokeDasharray="6 4"
            opacity="0.85"
          />
          {/* Cute feathery wings */}
          <path
            d="M22 60 Q4 44 10 34 Q22 36 27 52 Z"
            fill="#fef3c7"
            stroke="#f59e0b"
            strokeWidth="2"
          />
          <path
            d="M88 60 Q106 44 100 34 Q88 36 83 52 Z"
            fill="#fef3c7"
            stroke="#f59e0b"
            strokeWidth="2"
          />
          <text x="10" y="24" fontSize="13" fill="#f59e0b">
            ♪
          </text>
          <text x="89" y="24" fontSize="13" fill="#ec4899">
            ♫
          </text>
        </g>
      )}

      {/* Stage 6 & 7: Starry / Golden Aura */}
      {stage >= 6 && stage < 8 && (
        <circle
          cx="55"
          cy="58"
          r="43"
          fill={stage === 7 ? '#fef08a' : '#e0e7ff'}
          opacity="0.35"
        />
      )}

      <defs>
        <linearGradient id="pinoRainbow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f43f5e" />
          <stop offset="33%" stopColor="#f59e0b" />
          <stop offset="66%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
      </defs>

      {/* Shadow */}
      <ellipse cx="55" cy="98" rx="28" ry="6" fill="#78350f" opacity="0.2" />

      {/* Stage 6+: Starry Cape / Tailcoat behind body */}
      {stage >= 6 && (
        <path
          d="M28 60 Q18 86 26 94 L84 94 Q92 86 82 60 Z"
          fill={stage === 6 ? '#312e81' : stage === 7 ? '#1e293b' : '#4f46e5'}
          stroke={stage >= 7 ? '#fbbf24' : '#818cf8'}
          strokeWidth="2"
        />
      )}

      {/* Little round ears */}
      <circle cx="33" cy="39" r="9" fill="#fffbeb" stroke="#78350f" strokeWidth="2.5" />
      <circle cx="77" cy="39" r="9" fill="#fffbeb" stroke="#78350f" strokeWidth="2.5" />
      <circle cx="33" cy="39" r="4.5" fill="#fecdd3" />
      <circle cx="77" cy="39" r="4.5" fill="#fecdd3" />

      {/* Squishy mochi body */}
      <path
        d="M27 65 C25 41 37 33 55 33 C73 33 85 41 83 65 C82 86 73 95 55 95 C37 95 28 86 27 65 Z"
        fill={stage === 8 ? '#fffef5' : '#fffbeb'}
        stroke="#78350f"
        strokeWidth="2.8"
      />

      {/* Little stubby feet */}
      <ellipse cx="42" cy="94" rx="7" ry="4.5" fill="#fde68a" stroke="#78350f" strokeWidth="2" />
      <ellipse cx="68" cy="94" rx="7" ry="4.5" fill="#fde68a" stroke="#78350f" strokeWidth="2" />

      {/* Outfits by Stage */}
      {/* Stage 2: Red farmer scarf */}
      {stage === 2 && (
        <path
          d="M32 72 Q55 81 78 72 L75 79 Q55 87 35 79 Z"
          fill="#ef4444"
          stroke="#991b1b"
          strokeWidth="1.8"
        />
      )}

      {/* Stage 3: Denim overalls with musical note badge */}
      {stage === 3 && (
        <g>
          <path
            d="M31 74 L79 74 L77 92 Q55 96 33 92 Z"
            fill="#3b82f6"
            stroke="#1e3a8a"
            strokeWidth="2"
          />
          <rect x="37" y="65" width="6" height="12" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1.5" />
          <rect x="67" y="65" width="6" height="12" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1.5" />
          <circle cx="55" cy="83" r="6" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
          <text x="51.5" y="87" fontSize="10" fontWeight="bold" fill="#854d0e">
            ♪
          </text>
        </g>
      )}

      {/* Stage 4: Piano-key scarf! */}
      {stage === 4 && (
        <g>
          <rect x="31" y="71" width="48" height="11" rx="4" fill="#ffffff" stroke="#292524" strokeWidth="1.8" />
          {[38, 46, 54, 62, 70].map((x) => (
            <rect key={x} x={x} y="71" width="4" height="7" fill="#292524" />
          ))}
        </g>
      )}

      {/* Stage 5: Harvest King frilly apron + golden badge */}
      {stage === 5 && (
        <g>
          <path
            d="M32 73 L78 73 L76 92 Q55 96 34 92 Z"
            fill="#ffe4e6"
            stroke="#be123c"
            strokeWidth="2"
          />
          <circle cx="55" cy="83" r="6.5" fill="#fbbf24" stroke="#92400e" strokeWidth="1.5" />
          <text x="51" y="86.5" fontSize="9" fontWeight="bold" fill="#78350f">
            ★
          </text>
        </g>
      )}

      {/* Stage 6-8: Maestro bow tie & golden buttons */}
      {stage >= 6 && (
        <g>
          <path d="M46 73 L55 77 L46 81 Z" fill={stage === 8 ? '#f43f5e' : '#f59e0b'} stroke="#78350f" strokeWidth="1.4" />
          <path d="M64 73 L55 77 L64 81 Z" fill={stage === 8 ? '#f43f5e' : '#f59e0b'} stroke="#78350f" strokeWidth="1.4" />
          <circle cx="55" cy="77" r="2.8" fill="#fef08a" stroke="#78350f" strokeWidth="1.4" />
          <circle cx="55" cy="86" r="2" fill="#fbbf24" />
        </g>
      )}

      {/* Cute little arms */}
      <ellipse
        cx="27"
        cy="69"
        rx="6"
        ry="4.5"
        fill="#fffbeb"
        stroke="#78350f"
        strokeWidth="2.2"
        transform={bouncing ? 'rotate(-30 27 69)' : 'rotate(15 27 69)'}
      />
      <ellipse
        cx="83"
        cy="69"
        rx="6"
        ry="4.5"
        fill="#fffbeb"
        stroke="#78350f"
        strokeWidth="2.2"
        transform={bouncing ? 'rotate(30 83 69)' : 'rotate(-15 83 69)'}
      />

      {/* Stage 4 Conductor Baton */}
      {stage === 4 && (
        <line x1="87" y1="67" x2="101" y2="47" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" />
      )}

      {/* Cheeks */}
      <ellipse cx="38" cy="60" rx="5" ry="3" fill="#fda4af" opacity="0.75" />
      <ellipse cx="72" cy="60" rx="5" ry="3" fill="#fda4af" opacity="0.75" />

      {/* Face Expressions */}
      {isSleeping ? (
        <g>
          <path d="M40 54 Q44 58 48 54" stroke="#451a03" strokeWidth="2.3" fill="none" strokeLinecap="round" />
          <path d="M62 54 Q66 58 70 54" stroke="#451a03" strokeWidth="2.3" fill="none" strokeLinecap="round" />
          <circle cx="55" cy="61" r="2.2" fill="#fb7185" />
          <text x="80" y="30" fontSize="13" fontWeight="bold" fill="#fde68a">
            Zzz
          </text>
        </g>
      ) : isWorried ? (
        <g>
          <circle cx="44" cy="54" r="3.4" fill="#451a03" />
          <circle cx="66" cy="54" r="3.4" fill="#451a03" />
          <path d="M39 48 L47 50 M71 48 L63 50" stroke="#451a03" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M51 62 Q55 58 59 62" stroke="#451a03" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M84 44 Q88 50 84 53 Q80 50 84 44 Z" fill="#38bdf8" />
        </g>
      ) : isExcited ? (
        <g>
          {/* Sparkly star eyes */}
          <path d="M44 49 L45.5 53 L49.5 54 L45.5 55.5 L44 59.5 L42.5 55.5 L38.5 54 L42.5 53 Z" fill="#f59e0b" />
          <path d="M66 49 L67.5 53 L71.5 54 L67.5 55.5 L66 59.5 L64.5 55.5 L60.5 54 L64.5 53 Z" fill="#f59e0b" />
          <path d="M49 60 Q55 67 61 60" stroke="#451a03" strokeWidth="2.3" fill="#fda4af" strokeLinecap="round" />
        </g>
      ) : isHappy || bouncing ? (
        <g>
          <path d="M40 55 Q44 50 48 55" stroke="#451a03" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M62 55 Q66 50 70 55" stroke="#451a03" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M50 60 Q55 65 60 60" stroke="#451a03" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <circle cx="44" cy="54" r="3.6" fill="#451a03" />
          <circle cx="66" cy="54" r="3.6" fill="#451a03" />
          <circle cx="42.8" cy="52.6" r="1.2" fill="#ffffff" />
          <circle cx="64.8" cy="52.6" r="1.2" fill="#ffffff" />
          <path d="M51 60 Q55 63.5 59 60" stroke="#451a03" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </g>
      )}

      {/* Headgear / Sprout by Stage */}
      {/* Stage 1 & 3: Cute head sprout */}
      {(stage === 1 || stage === 3) && (
        <g>
          <path d="M55 34 L55 21" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" />
          <path d="M55 24 Q43 14 42 23 Q46 29 55 26" fill="#4ade80" stroke="#15803d" strokeWidth="1.8" />
          <path d="M55 23 Q67 13 68 22 Q64 28 55 25" fill="#86efac" stroke="#15803d" strokeWidth="1.8" />
        </g>
      )}

      {/* Stage 2: Straw hat */}
      {stage === 2 && (
        <g>
          <ellipse cx="55" cy="34" rx="30" ry="7" fill="#fde047" stroke="#a16207" strokeWidth="2" />
          <path d="M37 33 Q39 18 55 18 Q71 18 73 33 Z" fill="#facc15" stroke="#a16207" strokeWidth="2" />
          <path d="M38 30 Q55 34 72 30" stroke="#ef4444" strokeWidth="3.5" fill="none" />
        </g>
      )}

      {/* Stage 4: Artist Beret */}
      {stage === 4 && (
        <g>
          <ellipse cx="55" cy="31" rx="25" ry="10" fill="#4338ca" stroke="#1e1b4b" strokeWidth="2" />
          <path d="M55 21 L57 16" stroke="#1e1b4b" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {/* Stage 5: Harvest Flower Crown */}
      {stage === 5 && (
        <g>
          <path d="M34 33 Q55 24 76 33" stroke="#16a34a" strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx="42" cy="30" r="4.5" fill="#fb7185" stroke="#be123c" strokeWidth="1.3" />
          <circle cx="55" cy="27" r="5" fill="#facc15" stroke="#a16207" strokeWidth="1.3" />
          <circle cx="68" cy="30" r="4.5" fill="#fb7185" stroke="#be123c" strokeWidth="1.3" />
        </g>
      )}

      {/* Stage 6: Starry Top Hat */}
      {stage === 6 && (
        <g>
          <ellipse cx="55" cy="33" rx="26" ry="5.5" fill="#312e81" stroke="#1e1b4b" strokeWidth="2" />
          <rect x="40" y="13" width="30" height="20" rx="3" fill="#4338ca" stroke="#1e1b4b" strokeWidth="2" />
          <rect x="40" y="26" width="30" height="5" fill="#fbbf24" />
          <text x="50" y="23" fontSize="10" fill="#fef08a">
            ★
          </text>
        </g>
      )}

      {/* Stage 7 & 8: Golden Leaf Crown / Legendary Star Crown */}
      {stage >= 7 && (
        <g>
          <path
            d="M36 33 L41 18 L50 26 L55 13 L60 26 L69 18 L74 33 Z"
            fill="#fbbf24"
            stroke="#92400e"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="55" cy="25" r="3.2" fill={stage === 8 ? '#f43f5e' : '#38bdf8'} />
          <circle cx="44" cy="28" r="2.2" fill="#34d399" />
          <circle cx="66" cy="28" r="2.2" fill="#34d399" />
        </g>
      )}

      {/* Optional Dress-Up Outfit Overlays */}
      {outfit?.bodyId && OUTFIT_MAP[outfit.bodyId] && (
        <text x="84" y="84" textAnchor="middle" fontSize="22">
          {OUTFIT_MAP[outfit.bodyId].emoji}
        </text>
      )}
      {outfit?.faceId && (
        <>
          {outfit.faceId === 'face_glasses' ? (
            <g stroke="#292524" strokeWidth="2.2" fill="rgba(255,255,255,0.35)">
              <circle cx="44" cy="54" r="7.5" />
              <circle cx="66" cy="54" r="7.5" />
              <line x1="51.5" y1="54" x2="58.5" y2="54" />
            </g>
          ) : outfit.faceId === 'face_sunglass' ? (
            <g stroke="#1c1917" strokeWidth="2" fill="#18181b">
              <rect x="35" y="48" width="17" height="11" rx="4" />
              <rect x="58" y="48" width="17" height="11" rx="4" />
              <line x1="52" y1="53" x2="58" y2="53" />
            </g>
          ) : OUTFIT_MAP[outfit.faceId] ? (
            <text x="27" y="64" textAnchor="middle" fontSize="14">
              {OUTFIT_MAP[outfit.faceId].emoji}
            </text>
          ) : null}
        </>
      )}
      {outfit?.hatId && OUTFIT_MAP[outfit.hatId] && (
        <text x="55" y="23" textAnchor="middle" fontSize="24">
          {OUTFIT_MAP[outfit.hatId].emoji}
        </text>
      )}
    </svg>
  );
};
