import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { DESTINATION_MAP } from '../data/worldMap';
import { getMascotSpeech, MascotProgressInfo } from '../lib/mascot';
import { playSfx } from '../lib/sfx';
import { DestinationId, HealthStatus, QualityRank, SkyPhase } from '../types/game';
import { MascotArt, MascotMood } from './MascotArt';

interface MascotCardProps {
  progress: MascotProgressInfo;
  skyPhase: SkyPhase;
  health: HealthStatus;
  qualityRank: QualityRank;
  isReacting: boolean;
  currentDestination: DestinationId;
}

export const MascotCard: React.FC<MascotCardProps> = ({
  progress,
  skyPhase,
  health,
  qualityRank,
  isReacting,
  currentDestination,
}) => {
  const [tapCount, setTapCount] = useState(0);
  const [justTapped, setJustTapped] = useState(false);

  const isNight = skyPhase === 'night';
  const dest = DESTINATION_MAP[currentDestination];

  const handleTapMascot = () => {
    playSfx('pet');
    setTapCount((c) => c + 1);
    setJustTapped(true);
    window.setTimeout(() => setJustTapped(false), 2600);
  };

  let mood: MascotMood = 'normal';
  if (isNight) mood = 'sleeping';
  else if (health === 'wilted' || health === 'withered') mood = 'worried';
  else if (qualityRank === 'master' || progress.isMaxLevel) mood = 'excited';
  else if (isReacting || justTapped) mood = 'happy';

  const speech = getMascotSpeech({
    skyPhase,
    health,
    qualityRank,
    isMaxLevel: progress.isMaxLevel,
    tapSeed: tapCount,
    justTapped,
  });

  const pct = Math.round(progress.progressRatio * 100);

  return (
    <div
      className={`rounded-3xl border-2 p-3 shadow-sm backdrop-blur-sm transition-colors ${
        isNight
          ? 'bg-slate-900/80 border-indigo-700/70 text-indigo-50'
          : 'bg-gradient-to-r from-amber-50/95 via-yellow-50/90 to-emerald-50/90 border-amber-300/90 text-stone-800'
      }`}
    >
      <div className="flex items-center gap-3">
        {/* Interactive Yurukyara Mascot */}
        <button
          type="button"
          onClick={handleTapMascot}
          aria-label="ピノまるをなでる"
          className="relative shrink-0 active:scale-95 transition-transform focus:outline-none"
        >
          <MascotArt
            stage={progress.stage.stage}
            mood={mood}
            size={84}
            bouncing={isReacting || justTapped}
          />
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[10px] font-black shadow-2xs border border-amber-500">
            Lv.{progress.level}
          </span>
        </button>

        {/* Info + Speech Bubble + EXP Gauge */}
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-sm font-black truncate">{progress.stage.name}</span>
              {dest && dest.id !== 'japan' && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-800 shrink-0">
                  {dest.flag} {dest.name}
                </span>
              )}
            </div>
            <span
              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border shrink-0 ${progress.stage.badgeColor}`}
            >
              {progress.stage.title}
            </span>
          </div>

          {/* Speech Bubble */}
          <div
            className={`rounded-2xl rounded-tl-xs px-2.5 py-1.5 text-[11px] font-bold leading-snug ${
              isNight
                ? 'bg-indigo-950/90 border border-indigo-800 text-indigo-100'
                : 'bg-white/90 border border-amber-200 text-stone-700'
            }`}
          >
            {speech}
          </div>

          {/* EXP Bar */}
          <div>
            <div className="flex items-center justify-between text-[10px] font-bold opacity-80 mb-0.5 tabular-nums">
              {progress.isMaxLevel ? (
                <span className="text-amber-600 font-black flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> MAX LEVEL（最強！）
                </span>
              ) : (
                <span>
                  次のLvまで {(progress.nextLevelRequiredExp - progress.currentLevelExp).toLocaleString()} EXP
                </span>
              )}
              {progress.nextStage && (
                <span className="text-emerald-600 font-extrabold">
                  進化まであと{progress.levelsToNextStage}Lv
                </span>
              )}
            </div>
            <div className="h-2 rounded-full bg-stone-200/90 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
