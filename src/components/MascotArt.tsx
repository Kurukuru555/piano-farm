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

      {/* Headgear / Sprout by Stage (hidden when a dress-up hat is equipped!) */}
      {!outfit?.hatId && (
        <>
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
        </>
      )}

      {/* Custom SVG Dress-Up Outfit Overlays (fitted cleanly to Pinomaru's body!) */}
      {/* Body Accessories (neck / chest / wings) */}
      {outfit?.bodyId === 'body_scarf' && (
        <g>
          <rect x="34" y="69" width="42" height="9" rx="4" fill="#ffffff" stroke="#292524" strokeWidth="1.8" />
          <rect x="41" y="69" width="4" height="5.5" fill="#1c1917" />
          <rect x="49" y="69" width="4" height="5.5" fill="#1c1917" />
          <rect x="57" y="69" width="4" height="5.5" fill="#1c1917" />
          <rect x="65" y="69" width="4" height="5.5" fill="#1c1917" />
          <rect x="63" y="75" width="9" height="14" rx="3" fill="#ffffff" stroke="#292524" strokeWidth="1.6" />
          <rect x="66" y="78" width="3" height="4" fill="#1c1917" />
        </g>
      )}
      {outfit?.bodyId === 'body_bowtie' && (
        <g>
          <polygon points="55,74 44,68 44,80" fill="#ef4444" stroke="#991b1b" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="55,74 66,68 66,80" fill="#ef4444" stroke="#991b1b" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="55" cy="74" r="3.5" fill="#dc2626" stroke="#991b1b" strokeWidth="1.3" />
        </g>
      )}
      {outfit?.bodyId === 'body_apron' && (
        <g>
          <path d="M 38 72 L 72 72 L 76 92 Q 55 97 34 92 Z" fill="#fff1f2" stroke="#f43f5e" strokeWidth="1.8" />
          <circle cx="55" cy="83" r="4.5" fill="#fda4af" />
        </g>
      )}
      {(outfit?.bodyId === 'body_cape' || outfit?.bodyId === 'body_galaxy_cape_lv85') && (
        <g>
          <path
            d="M 30 70 Q 18 88 26 96 L 84 96 Q 92 88 80 70 Z"
            fill={outfit.bodyId === 'body_galaxy_cape_lv85' ? '#312e81' : '#4f46e5'}
            stroke="#fbbf24"
            strokeWidth="2"
            opacity="0.9"
          />
          <circle cx="42" cy="84" r="1.8" fill="#fef08a" />
          <circle cx="67" cy="82" r="2.2" fill="#fde047" />
          <circle cx="55" cy="89" r="1.6" fill="#38bdf8" />
        </g>
      )}
      {outfit?.bodyId === 'body_wings' && (
        <g>
          <path d="M 24 66 Q 5 52 12 40 Q 22 44 28 58 Z" fill="#fbcfe8" stroke="#ec4899" strokeWidth="1.8" />
          <path d="M 86 66 Q 105 52 98 40 Q 88 44 82 58 Z" fill="#bae6fd" stroke="#0ea5e9" strokeWidth="1.8" />
        </g>
      )}
      {(outfit?.bodyId === 'body_baton' || outfit?.bodyId === 'body_violin_lv50') && (
        <text x="88" y="78" textAnchor="middle" fontSize="20">
          {outfit.bodyId === 'body_baton' ? '🪄' : '🎻'}
        </text>
      )}
      {outfit?.bodyId === 'body_shady_furoshiki' && (
        <g>
          {/* Classic green karakusa thief furoshiki sack slung behind Pinomaru */}
          <ellipse cx="86" cy="76" rx="18" ry="16" fill="#15803d" stroke="#052e16" strokeWidth="2.2" />
          <path d="M 74 71 Q 86 64 98 71" fill="none" stroke="#86efac" strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M 74 81 Q 86 88 98 81" fill="none" stroke="#86efac" strokeWidth="1.8" strokeDasharray="3 3" />
          <circle cx="80" cy="60" r="4.5" fill="#16a34a" stroke="#052e16" strokeWidth="1.8" />
          <path d="M 38 72 Q 55 78 76 64" fill="none" stroke="#15803d" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}

      {/* Face Accessories (fitted on eyes / cheeks) */}
      {outfit?.faceId === 'face_glasses' && (
        <g stroke="#292524" strokeWidth="2.2" fill="rgba(255,255,255,0.35)">
          <circle cx="44" cy="54" r="7.5" />
          <circle cx="66" cy="54" r="7.5" />
          <line x1="51.5" y1="54" x2="58.5" y2="54" />
        </g>
      )}
      {outfit?.faceId === 'face_sunglass' && (
        <g stroke="#1c1917" strokeWidth="2" fill="#18181b">
          <rect x="35" y="48" width="17" height="11" rx="4" />
          <rect x="58" y="48" width="17" height="11" rx="4" />
          <line x1="52" y1="53" x2="58" y2="53" />
        </g>
      )}
      {outfit?.faceId === 'face_shady_sunglass' && (
        <g>
          {/* Neon blue & red shady sunglasses matching Dopagaki Thief */}
          <rect x="33" y="47" width="19" height="12" rx="2.5" fill="#09090b" stroke="#38bdf8" strokeWidth="2.2" />
          <rect x="58" y="47" width="19" height="12" rx="2.5" fill="#09090b" stroke="#f43f5e" strokeWidth="2.2" />
          <line x1="52" y1="52" x2="58" y2="52" stroke="#e2e8f0" strokeWidth="2" />
          <line x1="36" y1="50" x2="42" y2="50" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          <line x1="61" y1="50" x2="67" y2="50" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {outfit?.faceId === 'face_blush' && (
        <g fill="#fb7185" opacity="0.85">
          <circle cx="35" cy="61" r="3.5" />
          <circle cx="75" cy="61" r="3.5" />
        </g>
      )}
      {outfit?.faceId === 'face_star_cheek' && (
        <g fill="#facc15" stroke="#ca8a04" strokeWidth="0.8">
          <text x="34" y="65" textAnchor="middle" fontSize="11">★</text>
          <text x="76" y="65" textAnchor="middle" fontSize="11">★</text>
        </g>
      )}
      {outfit?.faceId === 'face_note_cheek' && (
        <g fill="#ec4899">
          <text x="34" y="65" textAnchor="middle" fontSize="11" fontWeight="900">♪</text>
          <text x="76" y="65" textAnchor="middle" fontSize="11" fontWeight="900">♪</text>
        </g>
      )}
      {outfit?.faceId === 'face_sparkle_eye' && (
        <g fill="#fef08a">
          <text x="44" y="57" textAnchor="middle" fontSize="10">✦</text>
          <text x="66" y="57" textAnchor="middle" fontSize="10">✦</text>
        </g>
      )}
      {outfit?.faceId === 'face_monocle_lv70' && (
        <g>
          <circle cx="66" cy="54" r="8" fill="rgba(254,240,138,0.22)" stroke="#d97706" strokeWidth="2.2" />
          <path d="M 74 56 Q 80 68 74 78" fill="none" stroke="#d97706" strokeWidth="1.5" strokeDasharray="2 2" />
        </g>
      )}

      {/* Hat Accessories (cleanly fitted on top of Pinomaru's head!) */}
      {outfit?.hatId === 'hat_ribbon' && (
        <g>
          <polygon points="55,31 41,22 43,35" fill="#f43f5e" stroke="#9f1239" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="55,31 69,22 67,35" fill="#f43f5e" stroke="#9f1239" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="55" cy="30" r="4" fill="#fb7185" stroke="#9f1239" strokeWidth="1.5" />
        </g>
      )}
      {outfit?.hatId === 'hat_beret' && (
        <g>
          <ellipse cx="55" cy="31" rx="26" ry="10" fill="#ec4899" stroke="#831843" strokeWidth="2" />
          <path d="M 55 21 L 58 15" stroke="#831843" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {outfit?.hatId === 'hat_headphone' && (
        <g>
          <path d="M 27 52 Q 27 20 55 20 Q 83 20 83 52" fill="none" stroke="#0ea5e9" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="21" y="46" width="9" height="16" rx="4" fill="#0284c7" stroke="#0c4a6e" strokeWidth="1.8" />
          <rect x="80" y="46" width="9" height="16" rx="4" fill="#0284c7" stroke="#0c4a6e" strokeWidth="1.8" />
        </g>
      )}
      {outfit?.hatId === 'hat_flower' && (
        <g>
          <path d="M 33 33 Q 55 24 77 33" stroke="#16a34a" strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx="40" cy="30" r="5" fill="#f472b6" stroke="#be185d" strokeWidth="1.3" />
          <circle cx="55" cy="27" r="5.5" fill="#fde047" stroke="#ca8a04" strokeWidth="1.3" />
          <circle cx="70" cy="30" r="5" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.3" />
        </g>
      )}
      {outfit?.hatId === 'hat_bunny' && (
        <g>
          <ellipse cx="42" cy="18" rx="6.5" ry="15" fill="#ffffff" stroke="#ec4899" strokeWidth="2" />
          <ellipse cx="42" cy="18" rx="3" ry="9" fill="#fbcfe8" />
          <ellipse cx="68" cy="18" rx="6.5" ry="15" fill="#ffffff" stroke="#ec4899" strokeWidth="2" />
          <ellipse cx="68" cy="18" rx="3" ry="9" fill="#fbcfe8" />
        </g>
      )}
      {outfit?.hatId === 'hat_tophat' && (
        <g>
          <ellipse cx="55" cy="33" rx="26" ry="5.5" fill="#1e1b4b" stroke="#fbbf24" strokeWidth="1.8" />
          <rect x="40" y="13" width="30" height="20" rx="3" fill="#312e81" stroke="#fbbf24" strokeWidth="1.8" />
          <rect x="40" y="26" width="30" height="4.5" fill="#fbbf24" />
        </g>
      )}
      {(outfit?.hatId === 'hat_tiara' || outfit?.hatId === 'hat_legend_crown_lv100') && (
        <g>
          <path
            d="M 37 33 L 42 18 L 50 26 L 55 12 L 60 26 L 68 18 L 73 33 Z"
            fill={outfit.hatId === 'hat_legend_crown_lv100' ? '#e0f2fe' : '#fde047'}
            stroke={outfit.hatId === 'hat_legend_crown_lv100' ? '#0284c7' : '#ca8a04'}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="55" cy="24" r="3.5" fill="#ec4899" />
        </g>
      )}
      {outfit?.hatId === 'hat_halo' && (
        <ellipse cx="55" cy="18" rx="19" ry="5.5" fill="none" stroke="#fde047" strokeWidth="3.5" />
      )}
      {outfit?.hatId === 'hat_witch_lv40' && (
        <g>
          <ellipse cx="55" cy="33" rx="29" ry="6" fill="#4c1d95" stroke="#fbbf24" strokeWidth="1.8" />
          <polygon points="36,32 55,6 74,32" fill="#5b21b6" stroke="#fbbf24" strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      )}
      {outfit?.hatId === 'hat_unicorn_lv60' && (
        <g>
          <polygon points="48,31 55,8 62,31" fill="#fde047" stroke="#ec4899" strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="39" cy="27" rx="5" ry="9" fill="#fbcfe8" stroke="#ec4899" strokeWidth="1.8" />
          <ellipse cx="71" cy="27" rx="5" ry="9" fill="#bae6fd" stroke="#0ea5e9" strokeWidth="1.8" />
        </g>
      )}
      {outfit?.hatId === 'hat_shady_hoodie' && (
        <g>
          {/* Deep dark shady hoodie cowl with red trim and hoodie drawstrings */}
          <path
            d="M 24 62 Q 22 20 55 18 Q 88 20 86 62 Q 80 34 55 32 Q 30 34 24 62 Z"
            fill="#1e293b"
            stroke="#f43f5e"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <line x1="45" y1="71" x2="43" y2="83" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round" />
          <line x1="65" y1="71" x2="67" y2="83" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {outfit?.hatId &&
        ![
          'hat_shady_hoodie',
          'hat_ribbon',
          'hat_beret',
          'hat_headphone',
          'hat_flower',
          'hat_bunny',
          'hat_tophat',
          'hat_tiara',
          'hat_legend_crown_lv100',
          'hat_halo',
          'hat_witch_lv40',
          'hat_unicorn_lv60',
        ].includes(outfit.hatId) &&
        OUTFIT_MAP[outfit.hatId] && (
          <text x="55" y="23" textAnchor="middle" fontSize="22">
            {OUTFIT_MAP[outfit.hatId].emoji}
          </text>
        )}
    </svg>
  );
};
