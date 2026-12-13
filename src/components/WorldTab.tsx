import React, { useMemo, useState } from 'react';
import { geoGraticule10, geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import countriesAtlas from 'world-atlas/countries-110m.json';
import { CheckCircle2, Compass, Globe, Lock, MapPin, Plane, Sparkles } from 'lucide-react';
import {
  DESTINATION_MAP,
  WORLD_DESTINATIONS,
  WorldBonuses,
} from '../data/worldMap';
import { playSfx } from '../lib/sfx';
import { DestinationId } from '../types/game';

interface WorldTabProps {
  coins: number;
  unlockedDestinations: DestinationId[];
  currentDestination: DestinationId;
  worldBonuses: WorldBonuses;
  onTravel: (destId: DestinationId) => void;
}

const MAP_WIDTH = 540;
const MAP_HEIGHT = 285;
const SPACE_PIN_POS: [number, number] = [500, 34];

// Precompute Natural Earth projection & country SVG paths once at module load
const projection = geoNaturalEarth1().fitExtent(
  [
    [10, 14],
    [MAP_WIDTH - 10, MAP_HEIGHT - 12],
  ],
  { type: 'Sphere' }
);
const pathGenerator = geoPath(projection);
const spherePath = pathGenerator({ type: 'Sphere' }) || '';
const graticulePath = pathGenerator(geoGraticule10()) || '';

const topology = countriesAtlas as unknown as Topology<{
  countries: GeometryCollection;
}>;
const countryFeatures = feature(topology, topology.objects.countries).features.map((f, idx) => ({
  key: String(f.id ?? idx),
  id: f.id !== undefined ? String(f.id).padStart(3, '0') : '',
  d: pathGenerator(f) || '',
}));

const PIN_COORDS: Record<DestinationId, [number, number]> = WORLD_DESTINATIONS.reduce(
  (acc, dest) => {
    if (dest.id === 'space') {
      acc[dest.id] = SPACE_PIN_POS;
    } else {
      const pt = projection([dest.lon, dest.lat]);
      acc[dest.id] = pt ? [pt[0], pt[1]] : [MAP_WIDTH / 2, MAP_HEIGHT / 2];
    }
    return acc;
  },
  {} as Record<DestinationId, [number, number]>
);

export const WorldTab: React.FC<WorldTabProps> = ({
  coins,
  unlockedDestinations,
  currentDestination,
  worldBonuses,
  onTravel,
}) => {
  const [selectedId, setSelectedId] = useState<DestinationId>(currentDestination);

  const unlockedSet = useMemo(() => new Set(unlockedDestinations), [unlockedDestinations]);

  const unlockedIsoSet = useMemo(() => {
    const set = new Set<string>();
    for (const id of unlockedDestinations) {
      const iso = DESTINATION_MAP[id]?.isoId;
      if (iso) set.add(iso);
    }
    return set;
  }, [unlockedDestinations]);

  const currentIso = DESTINATION_MAP[currentDestination]?.isoId ?? null;
  const selectedIso = DESTINATION_MAP[selectedId]?.isoId ?? null;

  const selected = DESTINATION_MAP[selectedId] || WORLD_DESTINATIONS[0];
  const isSelectedUnlocked = unlockedSet.has(selected.id);
  const isSelectedCurrent = currentDestination === selected.id;
  const canAffordSelected = coins >= selected.cost;

  const unlockedOrdered = WORLD_DESTINATIONS.filter((d) => unlockedSet.has(d.id));
  const progressPct = Math.round((unlockedDestinations.length / WORLD_DESTINATIONS.length) * 100);

  const handleSelect = (id: DestinationId) => {
    if (id !== selectedId) playSfx('tap');
    setSelectedId(id);
  };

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

      {/* Real Natural Earth SVG World Map */}
      <div className="rounded-3xl border-2 border-sky-300/90 bg-gradient-to-b from-slate-900 via-sky-950 to-sky-900 p-2 shadow-md overflow-hidden">
        <svg
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          className="w-full h-auto block select-none"
        >
          <defs>
            <radialGradient id="oceanGlow" cx="50%" cy="45%" r="60%">
              <stop offset="0%" stopColor="#bae6fd" />
              <stop offset="65%" stopColor="#7dd3fc" />
              <stop offset="100%" stopColor="#38bdf8" />
            </radialGradient>
            <clipPath id="globeClip">
              <path d={spherePath} />
            </clipPath>
          </defs>

          {/* Subtle Space Background Stars around globe */}
          {[
            [24, 24],
            [62, 16],
            [465, 18],
            [522, 54],
            [474, 48],
            [28, 258],
            [505, 256],
          ].map(([sx, sy], i) => (
            <circle key={i} cx={sx} cy={sy} r={i % 2 === 0 ? 1.4 : 1} fill="#fef08a" opacity="0.8" />
          ))}

          {/* Ocean Sphere */}
          <path d={spherePath} fill="url(#oceanGlow)" stroke="#0284c7" strokeWidth="1.4" />

          {/* Latitude / Longitude Graticule */}
          <path
            d={graticulePath}
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="0.55"
            opacity="0.55"
            clipPath="url(#globeClip)"
          />

          {/* Real Countries from Natural Earth 110m */}
          <g clipPath="url(#globeClip)">
            {countryFeatures.map((c) => {
              const isCurrCountry = currentIso !== null && c.id === currentIso;
              const isUnlockedCountry = unlockedIsoSet.has(c.id);
              const isSelCountry = selectedIso !== null && c.id === selectedIso;

              let fill = '#e5eedb';
              let stroke = '#8ab084';
              if (isCurrCountry) {
                fill = '#fbbf24';
                stroke = '#b45309';
              } else if (isUnlockedCountry) {
                fill = '#34d399';
                stroke = '#047857';
              } else if (isSelCountry) {
                fill = '#fde68a';
                stroke = '#d97706';
              }

              return (
                <path
                  key={c.key}
                  d={c.d}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isCurrCountry || isSelCountry ? 1.1 : 0.55}
                  className="transition-colors duration-300"
                />
              );
            })}
          </g>

          {/* Flight paths connecting unlocked destinations */}
          {unlockedOrdered.map((dest, idx) => {
            if (idx === 0) return null;
            const prev = unlockedOrdered[idx - 1];
            const [x1, y1] = PIN_COORDS[prev.id];
            const [x2, y2] = PIN_COORDS[dest.id];
            const midX = (x1 + x2) / 2;
            const midY = Math.min(y1, y2) - Math.min(36, Math.hypot(x2 - x1, y2 - y1) * 0.22);
            return (
              <path
                key={`${prev.id}-${dest.id}`}
                d={`M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}`}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.2"
                strokeDasharray="5 3"
                strokeLinecap="round"
                opacity="0.92"
              />
            );
          })}

          {/* Destination Pins (Exact Lat/Lon Projected) */}
          {WORLD_DESTINATIONS.map((dest) => {
            const [px, py] = PIN_COORDS[dest.id];
            const isUnlocked = unlockedSet.has(dest.id);
            const isCurrent = currentDestination === dest.id;
            const isSelected = selectedId === dest.id;

            return (
              <g
                key={dest.id}
                transform={`translate(${px}, ${py})`}
                onClick={() => handleSelect(dest.id)}
                className="cursor-pointer"
              >
                {isSelected && (
                  <circle
                    r="15"
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="2.2"
                    className="animate-ping"
                    opacity="0.65"
                  />
                )}
                <circle
                  r={isCurrent ? 10.5 : isSelected ? 9.5 : 7.5}
                  fill={
                    isCurrent
                      ? '#f59e0b'
                      : isUnlocked
                        ? '#10b981'
                        : '#64748b'
                  }
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <text
                  y="3.6"
                  textAnchor="middle"
                  fontSize={isCurrent ? '10' : '8.5'}
                >
                  {isUnlocked ? dest.flag : '🔒'}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="text-center text-[10px] font-bold text-sky-100/85 pt-1">
          開拓した国が地図上で色づきます！ピンをタップして旅先をチェック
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
                onClick={() => handleSelect(dest.id)}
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
