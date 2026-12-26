import React from 'react';
import { SpiritSpecies } from '../data/spiritsCatalog';

interface SpiritArtProps {
  species: SpiritSpecies;
  isShiny?: boolean;
  size?: number;
  bouncing?: boolean;
  sleeping?: boolean;
}

export const SpiritArt: React.FC<SpiritArtProps> = ({
  species,
  isShiny = false,
  size = 56,
  bouncing = false,
  sleeping = false,
}) => {
  const { bodyColor, accentColor, motif, rarity } = species;

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${
        bouncing ? 'animate-bounce' : ''
      }`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible">
        {/* Shiny Rainbow Halo / UR Golden Halo */}
        {(isShiny || rarity === 'UR') && (
          <circle
            cx="40"
            cy="42"
            r="34"
            fill="none"
            stroke={isShiny ? '#ec4899' : '#f59e0b'}
            strokeWidth="2.5"
            strokeDasharray="6 4"
            opacity="0.85"
          />
        )}

        {/* Ground Shadow */}
        <ellipse cx="40" cy="70" rx="20" ry="5" fill="rgba(0,0,0,0.14)" />

        {/* Ears / Wings / Horns by motif */}
        {motif === 'bunny' && (
          <>
            <ellipse cx="28" cy="18" rx="6" ry="14" fill={bodyColor} stroke={accentColor} strokeWidth="2" />
            <ellipse cx="52" cy="18" rx="6" ry="14" fill={bodyColor} stroke={accentColor} strokeWidth="2" />
            <ellipse cx="28" cy="18" rx="2.5" ry="8" fill="#fbcfe8" />
            <ellipse cx="52" cy="18" rx="2.5" ry="8" fill="#fbcfe8" />
          </>
        )}
        {motif === 'cat' && (
          <>
            <polygon points="18,34 22,14 35,24" fill={bodyColor} stroke={accentColor} strokeWidth="2" strokeLinejoin="round" />
            <polygon points="62,34 58,14 45,24" fill={bodyColor} stroke={accentColor} strokeWidth="2" strokeLinejoin="round" />
            <polygon points="22,29 24,19 31,24" fill="#fbcfe8" />
            <polygon points="58,29 56,19 49,24" fill="#fbcfe8" />
          </>
        )}
        {motif === 'bear' && (
          <>
            <circle cx="22" cy="24" r="9" fill={bodyColor} stroke={accentColor} strokeWidth="2" />
            <circle cx="58" cy="24" r="9" fill={bodyColor} stroke={accentColor} strokeWidth="2" />
            <circle cx="22" cy="24" r="4.5" fill={accentColor} opacity="0.35" />
            <circle cx="58" cy="24" r="4.5" fill={accentColor} opacity="0.35" />
          </>
        )}
        {motif === 'dragon' && (
          <>
            <path d="M 16 42 Q 4 30 14 24 Q 18 34 24 38 Z" fill={accentColor} opacity="0.85" />
            <path d="M 64 42 Q 76 30 66 24 Q 62 34 56 38 Z" fill={accentColor} opacity="0.85" />
            <polygon points="26,24 22,12 32,20" fill="#fde047" stroke="#b45309" strokeWidth="1.5" />
            <polygon points="54,24 58,12 48,20" fill="#fde047" stroke="#b45309" strokeWidth="1.5" />
          </>
        )}
        {motif === 'cloud' && (
          <>
            <circle cx="22" cy="40" r="13" fill={bodyColor} />
            <circle cx="58" cy="40" r="13" fill={bodyColor} />
            <circle cx="30" cy="28" r="13" fill={bodyColor} />
            <circle cx="50" cy="28" r="13" fill={bodyColor} />
          </>
        )}

        {/* Main Round Mochi Body */}
        <ellipse
          cx="40"
          cy="45"
          rx="24"
          ry="21"
          fill={bodyColor}
          stroke={accentColor}
          strokeWidth="2.2"
        />

        {/* Belly Highlight */}
        <ellipse cx="40" cy="51" rx="14" ry="10" fill="rgba(255,255,255,0.45)" />

        {/* Top Note / Crown / Star / Heart Motif */}
        {motif === 'eighth' && (
          <text x="40" y="22" textAnchor="middle" fontSize="18" fontWeight="900" fill={accentColor}>
            ♪
          </text>
        )}
        {motif === 'treble' && (
          <text x="40" y="22" textAnchor="middle" fontSize="18" fontWeight="900" fill={accentColor}>
            ♬
          </text>
        )}
        {motif === 'star' && (
          <text x="40" y="21" textAnchor="middle" fontSize="16">
            ⭐
          </text>
        )}
        {motif === 'heart' && (
          <text x="40" y="21" textAnchor="middle" fontSize="15">
            💖
          </text>
        )}
        {motif === 'crown' && (
          <polygon
            points="28,24 31,12 40,19 49,12 52,24"
            fill="#fbbf24"
            stroke="#b45309"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        )}

        {/* Cute Face */}
        {sleeping ? (
          <>
            <path d="M 27 43 Q 31 46 35 43" fill="none" stroke="#44403c" strokeWidth="2" strokeLinecap="round" />
            <path d="M 45 43 Q 49 46 53 43" fill="none" stroke="#44403c" strokeWidth="2" strokeLinecap="round" />
            <text x="58" y="26" fontSize="11" fontWeight="900" fill="#fde68a">
              Zzz
            </text>
          </>
        ) : (
          <>
            <circle cx="31" cy="42" r="3.1" fill="#292524" />
            <circle cx="49" cy="42" r="3.1" fill="#292524" />
            <circle cx="32" cy="40.8" r="1.1" fill="#ffffff" />
            <circle cx="50" cy="40.8" r="1.1" fill="#ffffff" />
            <ellipse cx="25" cy="47" rx="3.5" ry="2" fill="#fb7185" opacity="0.55" />
            <ellipse cx="55" cy="47" rx="3.5" ry="2" fill="#fb7185" opacity="0.55" />
            <path
              d="M 36 47 Q 40 51 44 47"
              fill="none"
              stroke="#44403c"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        )}

        {/* Shiny Sparkles */}
        {isShiny && (
          <>
            <text x="10" y="22" fontSize="12">✨</text>
            <text x="60" y="64" fontSize="12">✨</text>
          </>
        )}
      </svg>
    </div>
  );
};
