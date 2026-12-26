import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, Lock, Music, Play, Sparkles, Square } from 'lucide-react';
import { PINOMARU_SONGS } from '../data/pinomaruSongs';
import { DESTINATION_MAP } from '../data/worldMap';
import { getMascotSpeech, MascotProgressInfo } from '../lib/mascot';
import { playSfx } from '../lib/sfx';
import { DestinationId, HealthStatus, PinomaruOutfit, QualityRank, SkyPhase } from '../types/game';
import { MascotArt, MascotMood } from './MascotArt';

interface MascotCardProps {
  progress: MascotProgressInfo;
  skyPhase: SkyPhase;
  health: HealthStatus;
  qualityRank: QualityRank;
  isReacting: boolean;
  outfit?: PinomaruOutfit;
  currentDestination: DestinationId;
  bleConnected: boolean;
  playingSongStage: number | null;
  songLoading: boolean;
  songProgress: number;
  onPlaySong: (stage: number) => void;
  onStopSong: () => void;
}

export const MascotCard: React.FC<MascotCardProps> = ({
  progress,
  skyPhase,
  health,
  qualityRank,
  isReacting,
  outfit,
  currentDestination,
  bleConnected,
  playingSongStage,
  songLoading,
  songProgress,
  onPlaySong,
  onStopSong,
}) => {
  const [tapCount, setTapCount] = useState(0);
  const [justTapped, setJustTapped] = useState(false);
  const [recitalOpen, setRecitalOpen] = useState(false);

  const isNight = skyPhase === 'night';
  const dest = DESTINATION_MAP[currentDestination];
  const isPlayingAny = playingSongStage !== null;
  const currentStageSong =
    PINOMARU_SONGS.find((s) => s.stage === progress.stage.stage) || PINOMARU_SONGS[0];
  const playingSong =
    playingSongStage !== null
      ? PINOMARU_SONGS.find((s) => s.stage === playingSongStage) || null
      : null;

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
            mood={isPlayingAny ? 'happy' : mood}
            size={84}
            bouncing={isReacting || justTapped || isPlayingAny}
            outfit={outfit}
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
                <span
                  className={`font-black flex items-center gap-1 ${
                    isNight ? 'text-amber-300' : 'text-amber-600'
                  }`}
                >
                  <Sparkles className="w-3 h-3" /> MAX LEVEL（最強！）
                </span>
              ) : (
                <span>
                  次のLvまで {(progress.nextLevelRequiredExp - progress.currentLevelExp).toLocaleString()} EXP
                </span>
              )}
              {progress.nextStage && (
                <span
                  className={`font-extrabold ${
                    isNight ? 'text-emerald-300' : 'text-emerald-600'
                  }`}
                >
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

      {/* Pinomaru Original Piano Recital Bar */}
      <div
        className={`mt-2.5 pt-2 border-t ${
          isNight ? 'border-indigo-800/80' : 'border-amber-200/90'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={songLoading}
            onClick={() => {
              if (isPlayingAny) {
                onStopSong();
              } else {
                onPlaySong(currentStageSong.stage);
              }
            }}
            className={`flex-1 min-w-0 rounded-xl px-2.5 py-1.5 text-[11px] font-black flex items-center justify-between gap-2 transition-all active:scale-[0.98] ${
              isPlayingAny
                ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-xs'
                : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-xs'
            }`}
          >
            <span className="flex items-center gap-1.5 min-w-0">
              {songLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : isPlayingAny ? (
                <Square className="w-3 h-3 fill-current shrink-0" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current shrink-0" />
              )}
              <span className="truncate">
                {songLoading
                  ? 'ピアノ音源を読み込み中...'
                  : isPlayingAny && playingSong
                    ? `演奏中: ${playingSong.title}`
                    : `🎹 ピノまるの曲: ${currentStageSong.title}`}
              </span>
            </span>
            <span className="text-[9.5px] opacity-90 shrink-0 font-bold">
              {bleConnected ? 'CASIO出力' : 'スマホ音源'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx('tap');
              setRecitalOpen((o) => !o);
            }}
            className={`px-2 py-1.5 rounded-xl text-[10px] font-black flex items-center gap-0.5 shrink-0 border transition-colors ${
              isNight
                ? 'bg-slate-800 border-indigo-700 text-indigo-100'
                : 'bg-white/90 border-amber-300 text-stone-700 hover:bg-amber-100'
            }`}
          >
            <Music className="w-3 h-3 text-emerald-600" />
            <span>
              {progress.stage.stage}/8曲
            </span>
            {recitalOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>

        {/* Live Progress Bar while playing */}
        {isPlayingAny && !songLoading && (
          <div className="mt-1.5 h-1.5 rounded-full bg-stone-200/80 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 via-teal-400 to-sky-400 transition-all duration-100"
              style={{ width: `${Math.round(songProgress * 100)}%` }}
            />
          </div>
        )}

        {/* Expandable 8-Song Recital List */}
        {recitalOpen && (
          <div className="mt-2 space-y-1 max-h-52 overflow-y-auto pr-0.5">
            <div className="text-[10px] font-bold opacity-75 px-1">
              レベルが上がるとピノまるの腕前がどんどん超技巧に！（
              {bleConnected ? '🎹 CASIO PX-S1100 から自動演奏' : '📱 グランドピアノ音源で再生'}）
            </div>
            {PINOMARU_SONGS.map((s) => {
              const unlocked = progress.level >= s.minLevel;
              const isThisPlaying = playingSongStage === s.stage;
              return (
                <div
                  key={s.stage}
                  className={`rounded-xl px-2.5 py-1.5 border flex items-center justify-between gap-2 ${
                    isThisPlaying
                      ? 'bg-emerald-50 border-emerald-400 text-stone-900'
                      : unlocked
                        ? isNight
                          ? 'bg-slate-800/90 border-indigo-800 text-indigo-50'
                          : 'bg-white/90 border-amber-200 text-stone-800'
                        : isNight
                          ? 'bg-slate-900/60 border-slate-800 text-slate-500'
                          : 'bg-stone-100/80 border-stone-200 text-stone-400'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-black truncate">{s.title}</span>
                      <span className="text-[9px] font-bold opacity-75">
                        Lv.{s.minLevel}〜・約{Math.round(s.durationSec)}秒
                      </span>
                    </div>
                    <div className="text-[9.5px] opacity-80 truncate">{s.subtitle}</div>
                  </div>
                  {unlocked ? (
                    <button
                      type="button"
                      disabled={songLoading}
                      onClick={() => onPlaySong(s.stage)}
                      className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 ${
                        isThisPlaying
                          ? 'bg-rose-500 text-white'
                          : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                      }`}
                    >
                      {isThisPlaying ? (
                        <>
                          <Square className="w-2.5 h-2.5 fill-current" /> 停止
                        </>
                      ) : (
                        <>
                          <Play className="w-2.5 h-2.5 fill-current" /> 聴く
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="shrink-0 px-2 py-1 rounded-lg bg-stone-200/70 text-stone-500 text-[9.5px] font-bold flex items-center gap-0.5">
                      <Lock className="w-2.5 h-2.5" />
                      Lv.{s.minLevel}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
