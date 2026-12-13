import React, { useState } from 'react';
import { CheckCircle2, Compass, Globe, Lock, MapPin, Plane, Sparkles } from 'lucide-react';
import {
  DESTINATION_MAP,
  WORLD_DESTINATIONS,
  WorldBonuses,
} from '../data/worldMap';
import { DestinationId } from '../types/game';

interface WorldTabProps {
  coins: number;
  unlockedDestinations: DestinationId[];
  currentDestination: DestinationId;
  worldBonuses: WorldBonuses;
  onTravel: (destId: DestinationId) => void;
}

export const WorldTab: React.FC<WorldTabProps> = ({
  coins,
  unlockedDestinations,
  currentDestination,
  worldBonuses,
  onTravel,
}) => {
  const [selectedId, setSelectedId] = useState<DestinationId>(currentDestination);

  const unlockedSet = new Set(unlockedDestinations);
  const selected = DESTINATION_MAP[selectedId] || WORLD_DESTINATIONS[0];
  const isSelectedUnlocked = unlockedSet.has(selected.id);
  const isSelectedCurrent = currentDestination === selected.id;
  const canAffordSelected = coins >= selected.cost;

  const unlockedOrdered = WORLD_DESTINATIONS.filter((d) => unlockedSet.has(d.id));
  const progressPct = Math.round((unlockedDestinations.length / WORLD_DESTINATIONS.length) * 100);

  return (
    <div className="space-y-3">
      {/* Exploration Progress & Active Buffs */}
      <div className="rounded-2xl bg-white/92 border border-amber-200 p-3.5 shadow-xs space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-extrabold text-stone-800">
            <Globe className="w-4 h-4 text-sky-600" />
            ピノまるの世界開拓マップ
          </div>
          <span className="text-xs font-black text-emerald-700 tabular-nums">
            {unlockedDestinations.length} / {WORLD_DESTINATIONS.length} 開拓 ({progressPct}%)
          </span>
        </div>

        <div className="h-2 rounded-full bg-amber-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap gap-1.5 text-[10px] font-extrabold pt-0.5">
          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
            🌱 成長 +{worldBonuses.growthPct}%
          </span>
          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
            💰 売値 +{worldBonuses.sellPct}%
          </span>
          <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
            ✨ EXP +{worldBonuses.expPct}%
          </span>
        </div>
      </div>

      {/* Illustrated SVG World Map */}
      <div className="rounded-3xl border-2 border-sky-300/90 bg-gradient-to-b from-sky-200 via-sky-100 to-cyan-100 p-2 shadow-sm overflow-hidden">
        <svg viewBox="0 0 420 230" className="w-full h-auto block select-none">
          <defs>
            <linearGradient id="spaceCorner" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#312e81" />
            </linearGradient>
          </defs>

          {/* Ocean grid lines */}
          <g stroke="#7dd3fc" strokeWidth="0.6" opacity="0.55">
            <line x1="0" y1="58" x2="420" y2="58" strokeDasharray="3 3" />
            <line x1="0" y1="115" x2="420" y2="115" strokeDasharray="3 3" />
            <line x1="0" y1="172" x2="420" y2="172" strokeDasharray="3 3" />
            <line x1="105" y1="0" x2="105" y2="230" strokeDasharray="3 3" />
            <line x1="210" y1="0" x2="210" y2="230" strokeDasharray="3 3" />
            <line x1="315" y1="0" x2="315" y2="230" strokeDasharray="3 3" />
          </g>

          {/* Space Zone Corner (Top Right) */}
          <path
            d="M335 0 L420 0 L420 62 Q370 58 335 0 Z"
            fill="url(#spaceCorner)"
            opacity="0.88"
          />
          <circle cx="358" cy="14" r="1.2" fill="#fef08a" />
          <circle cx="404" cy="16" r="1.5" fill="#fef08a" />
          <circle cx="396" cy="44" r="1.1" fill="#e0e7ff" />
          <circle cx="366" cy="36" r="1.0" fill="#fde68a" />

          {/* Stylized Warm Continents */}
          <g fill="#a7f3d0" stroke="#34d399" strokeWidth="1.5" strokeLinejoin="round">
            {/* North America */}
            <path d="M35 45 Q65 28 115 36 Q135 55 122 86 Q105 104 88 114 Q74 102 60 88 Q36 74 35 45 Z" />
            {/* South America */}
            <path d="M104 122 Q130 120 154 146 Q156 176 134 206 Q118 202 114 176 Q100 150 104 122 Z" />
            {/* Europe */}
            <path d="M180 48 Q210 38 248 48 Q254 72 238 86 Q208 90 184 82 Q176 68 180 48 Z" />
            {/* Africa */}
            <path d="M188 94 Q225 90 256 108 Q268 134 252 164 Q236 190 218 186 Q200 162 194 134 Q180 112 188 94 Z" />
            {/* Asia */}
            <path d="M248 46 Q304 34 352 54 Q362 84 344 108 Q314 126 286 122 Q262 110 248 92 Z" />
            {/* Japan */}
            <path d="M352 84 Q362 88 360 102 Q353 106 350 96 Z" fill="#fde68a" stroke="#f59e0b" />
            {/* Australia */}
            <path d="M324 156 Q356 146 376 164 Q378 186 356 194 Q328 190 324 156 Z" />
          </g>

          {/* Flight paths connecting unlocked destinations */}
          {unlockedOrdered.map((dest, idx) => {
            if (idx === 0) return null;
            const prev = unlockedOrdered[idx - 1];
            const midX = (prev.x + dest.x) / 2;
            const midY = Math.min(prev.y, dest.y) - 18;
            return (
              <path
                key={`${prev.id}-${dest.id}`}
                d={`M ${prev.x} ${prev.y} Q ${midX} ${midY} ${dest.x} ${dest.y}`}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2"
                strokeDasharray="4 3"
                opacity="0.85"
              />
            );
          })}

          {/* Destination Pins */}
          {WORLD_DESTINATIONS.map((dest) => {
            const isUnlocked = unlockedSet.has(dest.id);
            const isCurrent = currentDestination === dest.id;
            const isSelected = selectedId === dest.id;

            return (
              <g
                key={dest.id}
                transform={`translate(${dest.x}, ${dest.y})`}
                onClick={() => setSelectedId(dest.id)}
                className="cursor-pointer"
              >
                {isSelected && (
                  <circle
                    r="13"
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="2"
                    className="animate-ping"
                    opacity="0.6"
                  />
                )}
                <circle
                  r={isCurrent ? 9.5 : isSelected ? 8.5 : 7}
                  fill={
                    isCurrent
                      ? '#f59e0b'
                      : isUnlocked
                        ? '#10b981'
                        : '#94a3b8'
                  }
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <text
                  y="3.5"
                  textAnchor="middle"
                  fontSize={isCurrent ? '9' : '8'}
                >
                  {isUnlocked ? dest.flag : '🔒'}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="text-center text-[10px] font-bold text-sky-900/75 pt-1">
          地図上のピンをタップして旅先をチェック！
        </div>
      </div>

      {/* Selected Destination Postcard */}
      <div className="rounded-3xl bg-gradient-to-b from-amber-50 to-white border-2 border-amber-300 p-3.5 shadow-sm space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="text-3xl leading-none">{selected.flag}</span>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-base font-black text-stone-800">{selected.name}</h3>
                {isSelectedCurrent && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[10px] font-black">
                    滞在中
                  </span>
                )}
              </div>
              <div className="text-[11px] font-bold text-stone-500">{selected.country}</div>
            </div>
          </div>

          <div className="text-right">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-900 text-[11px] font-extrabold">
              <span>{selected.souvenirEmoji}</span>
              <span>{selected.bonusLabel}</span>
            </span>
          </div>
        </div>

        {/* Postcard Note */}
        <div className="rounded-2xl bg-amber-100/60 border border-amber-200 px-3 py-2 text-xs font-bold text-stone-700 leading-relaxed">
          {isSelectedUnlocked
            ? `📮 「${selected.postcardNote}」`
            : `🗺️ 未開拓のエリア！旅立つとおみやげ「${selected.souvenirEmoji} ${selected.souvenirName}」と +${selected.travelExpReward.toLocaleString()} EXP が手に入ります。`}
        </div>

        {/* Action Button */}
        {isSelectedUnlocked ? (
          isSelectedCurrent ? (
            <div className="w-full py-2 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-extrabold flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              ピノまるは今ここに滞在中！
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onTravel(selected.id)}
              className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-xs active:scale-95"
            >
              <MapPin className="w-4 h-4" />
              この街へお出かけする（無料）
            </button>
          )
        ) : (
          <button
            type="button"
            disabled={!canAffordSelected}
            onClick={() => onTravel(selected.id)}
            className={`w-full py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all ${
              canAffordSelected
                ? 'bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-500 hover:to-orange-500 text-amber-950 shadow-sm active:scale-95'
                : 'bg-stone-200 text-stone-400 cursor-not-allowed'
            }`}
          >
            <Plane className="w-4 h-4" />
            {selected.cost.toLocaleString()} G で開拓して旅立つ！
          </button>
        )}
      </div>

      {/* All 12 Destinations List */}
      <div className="rounded-2xl bg-white/90 border border-amber-200 p-3.5 shadow-xs space-y-2">
        <div className="flex items-center gap-2 text-sm font-extrabold text-stone-800">
          <Compass className="w-4 h-4 text-amber-600" />
          世界一周リスト＆おみやげ
        </div>

        <div className="space-y-1.5">
          {WORLD_DESTINATIONS.map((dest) => {
            const isUnlocked = unlockedSet.has(dest.id);
            const isCurrent = currentDestination === dest.id;
            const isSelected = selectedId === dest.id;

            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => setSelectedId(dest.id)}
                className={`w-full flex items-center justify-between gap-2 rounded-2xl border p-2.5 text-left transition-all ${
                  isSelected
                    ? 'bg-amber-100/90 border-amber-400'
                    : isUnlocked
                      ? 'bg-emerald-50/50 border-emerald-200/80 hover:bg-emerald-50'
                      : 'bg-stone-50 border-stone-200 hover:bg-stone-100'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xl shrink-0">{dest.flag}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-stone-800 flex items-center gap-1.5">
                      <span className="truncate">{dest.name}</span>
                      {isCurrent && (
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-amber-400 text-amber-950">
                          NOW
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-stone-500">
                      {dest.souvenirEmoji} {dest.souvenirName}（{dest.bonusLabel}）
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  {isUnlocked ? (
                    <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-emerald-700">
                      <Sparkles className="w-3 h-3" /> 開拓済み
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-black px-2 py-1 rounded-lg ${
                        coins >= dest.cost
                          ? 'bg-amber-300 text-amber-950'
                          : 'bg-stone-200 text-stone-500'
                      }`}
                    >
                      <Lock className="w-3 h-3" />
                      {dest.cost.toLocaleString()}G
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
