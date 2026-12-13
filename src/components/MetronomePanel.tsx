import React, { useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Flame,
  Minus,
  Play,
  Plus,
  Square,
  Trophy,
  X,
} from 'lucide-react';
import { MetronomeSessionResult, RhythmHit } from '../types/game';

interface MetronomePanelProps {
  isNight: boolean;
  running: boolean;
  bpm: number;
  beatsPerMeasure: number;
  subdivision: number;
  currentBeat: number;
  lastHit: RhythmHit | null;
  combo: number;
  liveHitCount: number;
  lastResult: MetronomeSessionResult | null;
  onChangeBpm: (bpm: number) => void;
  onChangeBeats: (beats: number) => void;
  onChangeSubdivision: (sub: number) => void;
  onStart: () => void;
  onStop: () => void;
  onDismissResult: () => void;
}

const JUDGMENT_STYLE = {
  perfect: {
    label: 'PERFECT!',
    badge: 'bg-emerald-500 text-white',
    dot: 'bg-emerald-500',
  },
  good: {
    label: 'GOOD',
    badge: 'bg-sky-500 text-white',
    dot: 'bg-sky-500',
  },
  early: {
    label: '早い (走り)',
    badge: 'bg-amber-500 text-white',
    dot: 'bg-amber-500',
  },
  late: {
    label: '遅い (もたり)',
    badge: 'bg-rose-500 text-white',
    dot: 'bg-rose-500',
  },
} as const;

const GRADE_STYLE = {
  S: 'bg-amber-400 text-amber-950 border-amber-500',
  A: 'bg-emerald-500 text-white border-emerald-600',
  B: 'bg-sky-500 text-white border-sky-600',
  C: 'bg-stone-400 text-white border-stone-500',
} as const;

export const MetronomePanel: React.FC<MetronomePanelProps> = ({
  isNight,
  running,
  bpm,
  beatsPerMeasure,
  subdivision,
  currentBeat,
  lastHit,
  combo,
  liveHitCount,
  lastResult,
  onChangeBpm,
  onChangeBeats,
  onChangeSubdivision,
  onStart,
  onStop,
  onDismissResult,
}) => {
  const [expanded, setExpanded] = useState(false);

  // Clamp timing meter marker to [-100ms, +100ms] -> [0%, 100%]
  const meterPct = lastHit
    ? Math.max(4, Math.min(96, 50 + (lastHit.deltaMs / 100) * 46))
    : 50;

  return (
    <div
      className={`rounded-2xl border shadow-xs backdrop-blur-sm overflow-hidden transition-colors ${
        isNight
          ? 'bg-slate-900/75 border-indigo-700/60 text-indigo-50'
          : 'bg-white/88 border-amber-200 text-stone-800'
      }`}
    >
      {/* Compact Top Bar (always visible) */}
      <div className="px-3 py-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="flex items-center gap-2 min-w-0 text-left"
        >
          <Activity
            className={`w-4 h-4 shrink-0 ${running ? 'text-emerald-500 animate-pulse' : 'text-amber-500'}`}
          />
          <div className="min-w-0">
            <div className="text-xs font-extrabold flex items-center gap-1.5">
              <span>メトロノーム＆リズム採点</span>
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900">
                ♩={bpm} ({beatsPerMeasure}/4)
              </span>
            </div>
          </div>
          {expanded ? (
            <ChevronUp className="w-4 h-4 opacity-60 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 opacity-60 shrink-0" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            if (running) {
              onStop();
            } else {
              setExpanded(true);
              onStart();
            }
          }}
          className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-black shadow-xs active:scale-95 shrink-0 ${
            running
              ? 'bg-rose-500 hover:bg-rose-600 text-white'
              : 'bg-emerald-500 hover:bg-emerald-600 text-white'
          }`}
        >
          {running ? (
            <>
              <Square className="w-3 h-3 fill-current" />
              停止・採点
            </>
          ) : (
            <>
              <Play className="w-3 h-3 fill-current" />
              開始
            </>
          )}
        </button>
      </div>

      {/* Live Visual Beat & Real-time Rhythm Meter (shown whenever running) */}
      {running && (
        <div
          className={`px-3 pb-3 pt-2 border-t space-y-2.5 ${
            isNight ? 'border-indigo-800/80' : 'border-amber-100'
          }`}
        >
          {/* Beat LEDs */}
          <div className="flex items-center justify-center gap-2.5">
            {Array.from({ length: beatsPerMeasure }).map((_, idx) => {
              const active = currentBeat === idx;
              const isFirst = idx === 0;
              return (
                <div
                  key={idx}
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black transition-all duration-75 ${
                    active
                      ? isFirst
                        ? 'bg-amber-400 text-amber-950 scale-125 shadow-md shadow-amber-400/50'
                        : 'bg-emerald-500 text-white scale-115 shadow-md shadow-emerald-400/40'
                      : isNight
                        ? 'bg-slate-800 text-slate-500'
                        : 'bg-stone-200 text-stone-500'
                  }`}
                >
                  {idx + 1}
                </div>
              );
            })}
          </div>

          {/* Live Judgment + Combo */}
          <div className="flex items-center justify-between gap-2 min-h-[28px]">
            {lastHit ? (
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                    JUDGMENT_STYLE[lastHit.judgment].badge
                  }`}
                >
                  {JUDGMENT_STYLE[lastHit.judgment].label}
                </span>
                <span className="text-xs font-mono font-bold opacity-80 tabular-nums">
                  {lastHit.deltaMs > 0 ? `+${lastHit.deltaMs}` : lastHit.deltaMs}ms
                </span>
              </div>
            ) : (
              <span className="text-[11px] opacity-70">
                クリックに合わせて鍵盤を弾くとリアルタイム判定！
              </span>
            )}

            <div className="flex items-center gap-2 text-xs font-black">
              {combo >= 2 && (
                <span className="flex items-center gap-0.5 text-orange-500 tabular-nums">
                  <Flame className="w-3.5 h-3.5" />
                  {combo}
                </span>
              )}
              <span className="text-[11px] opacity-65 tabular-nums">{liveHitCount}打鍵</span>
            </div>
          </div>

          {/* Real-time Timing Offset Gauge */}
          <div>
            <div className="relative h-3 rounded-full bg-stone-200/90 overflow-hidden">
              {/* Perfect center zone */}
              <div className="absolute inset-y-0 left-[38%] right-[38%] bg-emerald-200/80" />
              {/* Center line */}
              <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-emerald-600" />
              {/* Current hit marker */}
              {lastHit && (
                <div
                  className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm transition-all duration-75 ${
                    JUDGMENT_STYLE[lastHit.judgment].dot
                  }`}
                  style={{ left: `${meterPct}%` }}
                />
              )}
            </div>
            <div className="flex justify-between text-[10px] opacity-65 mt-0.5 font-bold">
              <span>◀ 早い</span>
              <span>ジャスト</span>
              <span>遅い ▶</span>
            </div>
          </div>
        </div>
      )}

      {/* Expanded Settings (BPM, Time Signature, Subdivision) */}
      {expanded && (
        <div
          className={`px-3 pb-3 pt-2.5 border-t space-y-2.5 text-xs ${
            isNight ? 'border-indigo-800/80' : 'border-amber-100'
          }`}
        >
          {/* BPM Controls */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold">テンポ (BPM)</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onChangeBpm(bpm - 5)}
                  className="px-2 py-1 rounded-lg bg-amber-100 text-stone-800 font-bold text-[11px] active:scale-95"
                >
                  -5
                </button>
                <button
                  type="button"
                  onClick={() => onChangeBpm(bpm - 1)}
                  className="p-1 rounded-lg bg-amber-100 text-stone-800 active:scale-95"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-11 text-center font-mono font-black text-sm tabular-nums">
                  {bpm}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeBpm(bpm + 1)}
                  className="p-1 rounded-lg bg-amber-100 text-stone-800 active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onChangeBpm(bpm + 5)}
                  className="px-2 py-1 rounded-lg bg-amber-100 text-stone-800 font-bold text-[11px] active:scale-95"
                >
                  +5
                </button>
              </div>
            </div>
            <input
              type="range"
              min={40}
              max={208}
              value={bpm}
              onChange={(e) => onChangeBpm(Number(e.target.value))}
              className="w-full accent-emerald-500"
            />
          </div>

          {/* Time Signature & Subdivision */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold opacity-75 mr-1">拍子</span>
              {[2, 3, 4, 6].map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => onChangeBeats(b)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-extrabold ${
                    beatsPerMeasure === b
                      ? 'bg-emerald-500 text-white'
                      : isNight
                        ? 'bg-slate-800 text-indigo-200'
                        : 'bg-stone-100 text-stone-700'
                  }`}
                >
                  {b === 6 ? '6/8' : `${b}/4`}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold opacity-75 mr-1">判定</span>
              {[
                { sub: 1, label: '4分' },
                { sub: 2, label: '8分' },
                { sub: 4, label: '16分' },
              ].map((item) => (
                <button
                  key={item.sub}
                  type="button"
                  onClick={() => onChangeSubdivision(item.sub)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-extrabold ${
                    subdivision === item.sub
                      ? 'bg-sky-500 text-white'
                      : isNight
                        ? 'bg-slate-800 text-indigo-200'
                        : 'bg-stone-100 text-stone-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Post-Session Rhythm Scoring Report Card */}
      {!running && lastResult && (
        <div className="p-3 border-t-2 border-emerald-300 bg-gradient-to-b from-emerald-50 to-amber-50 text-stone-800 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-11 h-11 rounded-2xl border-2 flex items-center justify-center text-xl font-black shadow-xs ${
                  GRADE_STYLE[lastResult.grade]
                }`}
              >
                {lastResult.grade}
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
                  <Trophy className="w-3.5 h-3.5 text-amber-500" />
                  リズム採点結果（BPM {lastResult.bpm}）
                </div>
                <div className="text-lg font-black tabular-nums leading-tight">
                  {lastResult.score}
                  <span className="text-xs font-bold text-stone-500"> / 100点</span>
                  <span className="ml-2 text-xs font-bold text-orange-600">
                    最大 {lastResult.maxCombo} コンボ
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onDismissResult}
              className="p-1 rounded-full bg-white/80 text-stone-500 hover:bg-stone-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="text-xs font-bold text-stone-700 bg-white/85 rounded-xl px-2.5 py-1.5 border border-emerald-200">
            💡 {lastResult.tendencyLabel}（平均誤差 ±{lastResult.avgAbsErrorMs}ms）
          </div>

          {/* Breakdown Counts */}
          <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-bold">
            <div className="rounded-xl bg-emerald-100 text-emerald-900 py-1.5">
              <div>PERFECT</div>
              <div className="text-sm font-black tabular-nums">{lastResult.perfectCount}</div>
            </div>
            <div className="rounded-xl bg-sky-100 text-sky-900 py-1.5">
              <div>GOOD</div>
              <div className="text-sm font-black tabular-nums">{lastResult.goodCount}</div>
            </div>
            <div className="rounded-xl bg-amber-100 text-amber-900 py-1.5">
              <div>早い</div>
              <div className="text-sm font-black tabular-nums">{lastResult.earlyCount}</div>
            </div>
            <div className="rounded-xl bg-rose-100 text-rose-900 py-1.5">
              <div>遅い</div>
              <div className="text-sm font-black tabular-nums">{lastResult.lateCount}</div>
            </div>
          </div>

          {/* Mini Timing Drift Chart */}
          {lastResult.recentDeltas.length > 0 && (
            <div className="bg-white/80 rounded-xl p-2 border border-amber-200/80">
              <div className="text-[10px] font-bold text-stone-500 mb-1 flex justify-between">
                <span>ズレの推移（上:遅い / 中央:ジャスト / 下:早い）</span>
                <span>{lastResult.totalHits}打鍵</span>
              </div>
              <div className="relative h-12 flex items-center gap-[2px]">
                <div className="absolute inset-x-0 top-1/2 h-[1px] bg-emerald-400/70" />
                {lastResult.recentDeltas.map((d, idx) => {
                  const clamped = Math.max(-90, Math.min(90, d));
                  const heightPct = Math.max(8, (Math.abs(clamped) / 90) * 48);
                  const isGood = Math.abs(d) <= 45;
                  return (
                    <div key={idx} className="relative flex-1 h-full">
                      <div
                        className={`absolute inset-x-0 rounded-xs ${
                          isGood ? 'bg-emerald-500' : d < 0 ? 'bg-amber-500' : 'bg-rose-500'
                        }`}
                        style={
                          d >= 0
                            ? { bottom: '50%', height: `${heightPct}%` }
                            : { top: '50%', height: `${heightPct}%` }
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
