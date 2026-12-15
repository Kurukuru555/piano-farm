import React from 'react';
import {
  AlertTriangle,
  Circle,
  Droplets,
  Lock,
  Mic,
  MicOff,
  Moon,
  Plus,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  CROP_MAP,
  getNextPremiumTierInfo,
  getPremiumTierInfo,
  MAX_PLOTS,
  MAX_PREMIUM_POINTS,
  QUALITY_MAP,
} from '../data/catalog';
import { downgradeQualityRank } from '../lib/gameEngine';
import { TimePowerInfo } from '../lib/timeCurve';
import {
  ExpressivenessBreakdown,
  FloatingParticle,
  GameState,
  HealthStatus,
} from '../types/game';
import { CropArt } from './CropArt';

interface FarmTabProps {
  state: GameState;
  timePower: TimePowerInfo;
  farmHealth: { status: HealthStatus; hoursElapsed: number; isProtected: boolean };
  expressiveness: ExpressivenessBreakdown;
  damperPressed: boolean;
  isSpamming: boolean;
  lastNoteInfo: { note: number; velocity: number } | null;
  particles: FloatingParticle[];
  onOpenSeedModal: (plotIndex: number) => void;
  onHarvest: (plotIndex: number) => void;
  onClearWithered: (plotIndex: number) => void;
  onApplyNutritionDrink: (plotIndex: number) => void;
  onGoToShop: () => void;
  isRecording: boolean;
  recordingElapsedMs: number;
  recordingNoteCount: number;
  recordingCount: number;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onGoToLog: () => void;
  micConnected: boolean;
  micLevel: number;
  micSensitivity: number;
  onChangeMicSensitivity: (val: number) => void;
  onDisconnectMic: () => void;
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
function formatMidiNote(note: number): string {
  const octave = Math.floor(note / 12) - 1;
  return `${NOTE_NAMES[note % 12]}${octave}`;
}

function formatDuration(ms: number): string {
  const sec = Math.floor(ms / 1000);
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export const FarmTab: React.FC<FarmTabProps> = ({
  state,
  timePower,
  farmHealth,
  expressiveness,
  damperPressed,
  isSpamming,
  lastNoteInfo,
  particles,
  onOpenSeedModal,
  onHarvest,
  onClearWithered,
  onApplyNutritionDrink,
  onGoToShop,
  isRecording,
  recordingElapsedMs,
  recordingNoteCount,
  recordingCount,
  onStartRecording,
  onStopRecording,
  onGoToLog,
  micConnected,
  micLevel,
  micSensitivity,
  onChangeMicSensitivity,
  onDisconnectMic,
}) => {
  const isNight = timePower.isSleepTime;
  const currentQualityInfo = QUALITY_MAP[expressiveness.rank];

  const protectionHoursLeft =
    state.protectionUntil && state.protectionUntil > Date.now()
      ? Math.ceil((state.protectionUntil - Date.now()) / (1000 * 60 * 60))
      : 0;

  return (
    <div className="space-y-3">
      {/* Acoustic Piano Microphone Control Bar (shown only when mic is active) */}
      {micConnected && (
        <div
          className={`rounded-2xl border p-3 shadow-xs space-y-2 ${
            isNight
              ? 'bg-violet-950/85 border-violet-700/80 text-violet-100'
              : 'bg-violet-50/95 border-violet-300 text-violet-950'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-black min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <Mic className="w-3.5 h-3.5 text-violet-600 shrink-0" />
              <span className="truncate">アコースティックマイク入力中</span>
            </div>
            <button
              type="button"
              onClick={onDisconnectMic}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-[11px] font-extrabold shrink-0 active:scale-95"
            >
              <MicOff className="w-3 h-3" />
              停止
            </button>
          </div>

          {/* Live Volume Meter */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold opacity-75 shrink-0">音量</span>
            <div className="flex-1 h-2 rounded-full bg-violet-200/80 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 transition-all duration-75"
                style={{ width: `${Math.max(2, Math.round(micLevel * 100))}%` }}
              />
            </div>
          </div>

          {/* Sensitivity Slider */}
          <div className="flex items-center gap-2 text-[10px] font-bold">
            <span className="opacity-75 shrink-0">感度</span>
            <span className="opacity-60">低</span>
            <input
              type="range"
              min={0.1}
              max={1.0}
              step={0.05}
              value={micSensitivity}
              onChange={(e) => onChangeMicSensitivity(Number(e.target.value))}
              className="flex-1 accent-violet-600 h-1.5"
            />
            <span className="opacity-60">高</span>
            <span className="tabular-nums w-8 text-right font-extrabold">
              {Math.round(micSensitivity * 100)}%
            </span>
          </div>
        </div>
      )}

      {/* Live Performance Monitor (Music-stand friendly) */}
      <div
        className={`rounded-2xl border p-3 shadow-xs backdrop-blur-sm ${
          isNight
            ? 'bg-slate-900/75 border-indigo-700/60 text-indigo-50'
            : 'bg-white/85 border-amber-200 text-stone-800'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold opacity-70">現在の品質見込み（直近100打鍵）</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-black border ${currentQualityInfo.badgeClass}`}
              >
                {currentQualityInfo.label} (×{currentQualityInfo.multiplier.toFixed(1)})
              </span>
              <span className="text-lg font-black tabular-nums">
                {expressiveness.total}
                <span className="text-xs font-semibold opacity-65"> / 100点</span>
              </span>
            </div>
          </div>

          <div className="text-right text-[11px] space-y-1">
            <div className="flex items-center justify-end gap-1.5">
              <span
                className={`px-2 py-0.5 rounded-md font-bold ${
                  damperPressed
                    ? 'bg-sky-500 text-white'
                    : isNight
                      ? 'bg-slate-800 text-slate-400'
                      : 'bg-stone-100 text-stone-500'
                }`}
              >
                ペダル {damperPressed ? 'ON' : 'OFF'}
              </span>
            </div>
            <div className="opacity-75 font-mono">
              {lastNoteInfo
                ? `♪ ${formatMidiNote(lastNoteInfo.note)} / 強さ ${lastNoteInfo.velocity}`
                : '鍵盤を弾くと育ちます'}
            </div>
          </div>
        </div>

        {/* Anti-cheat indicator */}
        {isSpamming && (
          <div className="mt-2 rounded-xl bg-amber-100 border border-amber-300 px-2.5 py-1.5 text-xs font-bold text-amber-900 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            同じ鍵盤の連打を検知中（成長×0.1倍）。いろいろな音で弾いてみよう！
          </div>
        )}

        {/* One-tap MIDI Recording Bar */}
        <div
          className={`mt-2.5 pt-2.5 border-t flex items-center justify-between gap-2 ${
            isNight ? 'border-indigo-800/80' : 'border-amber-200/80'
          }`}
        >
          {isRecording ? (
            <>
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
                <div className="text-xs font-extrabold text-rose-600 tabular-nums truncate">
                  録音中 {formatDuration(recordingElapsedMs)} ・ {recordingNoteCount}音
                </div>
              </div>
              <button
                type="button"
                onClick={onStopRecording}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-black shadow-xs active:scale-95 shrink-0"
              >
                <Square className="w-3 h-3 fill-current" />
                停止して保存
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onStartRecording}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-extrabold shadow-xs active:scale-95"
              >
                <Circle className="w-3 h-3 fill-current" />
                演奏を録音
              </button>
              <button
                type="button"
                onClick={onGoToLog}
                className={`flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-xl transition-colors ${
                  isNight
                    ? 'bg-slate-800 text-indigo-200 hover:bg-slate-700'
                    : 'bg-amber-100/80 text-stone-700 hover:bg-amber-200/80'
                }`}
              >
                <Mic className="w-3.5 h-3.5 text-rose-500" />
                録音一覧 ({recordingCount})
              </button>
            </>
          )}
        </div>
      </div>

      {/* Sleep / Protection / Wither Status Banners */}
      {isNight && (
        <div className="rounded-2xl bg-indigo-950/90 border border-indigo-700 px-3.5 py-2.5 text-indigo-100 flex items-center gap-2.5 shadow-sm">
          <Moon className="w-5 h-5 text-amber-300 shrink-0" />
          <div className="text-xs leading-relaxed">
            <div className="font-extrabold text-amber-200">おやすみタイム（21:00〜翌5:59）</div>
            <div className="opacity-85">
              野菜たちはぐっすり眠っています。弾いても成長しませんが、朝6時から太陽パワー2.0倍で再スタート！
            </div>
          </div>
        </div>
      )}

      {farmHealth.isProtected && protectionHoursLeft > 0 && (
        <div className="rounded-2xl bg-emerald-50/95 border border-emerald-300 px-3.5 py-2 text-emerald-900 flex items-center gap-2 text-xs font-bold">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            {state.protectionLabel || '保護アイテム'}稼働中（残り約 {protectionHoursLeft} 時間・枯れ防止）
          </span>
        </div>
      )}

      {farmHealth.status === 'dry' && (
        <div className="rounded-2xl bg-amber-100 border-2 border-amber-400 px-3.5 py-2.5 text-amber-950 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold">
              <Droplets className="w-4 h-4 text-sky-600 shrink-0" />
              土が乾いています！100打鍵で水やり回復
            </div>
            <span className="text-xs font-black tabular-nums">
              {state.recoveryKeystrokes} / 100
            </span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-amber-200 overflow-hidden">
            <div
              className="h-full bg-sky-500 transition-all duration-200"
              style={{ width: `${Math.min(100, state.recoveryKeystrokes)}%` }}
            />
          </div>
        </div>
      )}

      {farmHealth.status === 'wilted' && (
        <div className="rounded-2xl bg-rose-100 border-2 border-rose-400 px-3.5 py-2.5 text-rose-950 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              しおれ中！成長ストップ＆品質1ランク低下（100打鍵で回復）
            </div>
            <span className="text-xs font-black tabular-nums">
              {state.recoveryKeystrokes} / 100
            </span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-rose-200 overflow-hidden">
            <div
              className="h-full bg-rose-500 transition-all duration-200"
              style={{ width: `${Math.min(100, state.recoveryKeystrokes)}%` }}
            />
          </div>
        </div>
      )}

      {farmHealth.status === 'withered' && (
        <div className="rounded-2xl bg-stone-800 border-2 border-stone-600 px-3.5 py-2.5 text-stone-100 shadow-sm text-xs">
          <div className="font-extrabold text-amber-300 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            72時間以上放置されたため野菜が枯れてしまいました…
          </div>
          <p className="mt-1 opacity-85">
            枯れた野菜を抜くと「たい肥」が残り、次に植える作物の成長が +10% になります。
          </p>
        </div>
      )}

      {/* Farm Plots Grid + Floating Particles */}
      <div className="relative">
        {/* Particle overlay */}
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {particles.map((p) => (
            <span
              key={p.id}
              className="animate-float-up absolute bottom-1/3 font-extrabold select-none drop-shadow-sm"
              style={{
                left: `${p.x}%`,
                color: p.kind === 'droplet' ? '#0ea5e9' : p.kind === 'zzz' ? '#fde68a' : p.color,
                fontSize: p.kind === 'note' ? '1.35rem' : '1.05rem',
              }}
            >
              {p.kind === 'droplet' ? '💧' : p.label}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {state.plots.slice(0, state.unlockedPlots).map((plot) => {
            if (!plot.cropId) {
              return (
                <button
                  key={plot.index}
                  type="button"
                  onClick={() => onOpenSeedModal(plot.index)}
                  className={`group rounded-3xl border-2 border-dashed p-4 min-h-[212px] flex flex-col items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                    isNight
                      ? 'bg-slate-900/55 border-indigo-700/70 text-indigo-200 hover:bg-slate-800/70'
                      : 'bg-amber-100/75 border-amber-400/80 text-amber-900 hover:bg-amber-100'
                  }`}
                >
                  <div className="w-12 h-12 rounded-full bg-emerald-500/15 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Plus className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div className="text-sm font-extrabold">タネを植える</div>
                  <div className="text-[11px] opacity-70">畑 #{plot.index + 1}</div>
                  {plot.hasCompost && (
                    <span className="mt-1 px-2 py-0.5 rounded-full bg-amber-300/90 text-amber-950 text-[10px] font-extrabold">
                      🌿 たい肥あり（成長+10%）
                    </span>
                  )}
                </button>
              );
            }

            const crop = CROP_MAP[plot.cropId];
            const progress = Math.min(1, plot.growthPoints / crop.requiredPoints);
            const percent = Math.floor(progress * 100);
            const isReady = progress >= 1 && farmHealth.status !== 'withered';
            const premPts = plot.premiumPoints || 0;
            const premInfo = getPremiumTierInfo(premPts);
            const nextPrem = getNextPremiumTierInfo(premInfo.tier);
            const premPct = Math.min(100, Math.round((premPts / MAX_PREMIUM_POINTS) * 100));
            const expectedRank = plot.witherPenalty
              ? downgradeQualityRank(expressiveness.rank)
              : expressiveness.rank;
            const expectedQuality = QUALITY_MAP[expectedRank];

            return (
              <div
                key={plot.index}
                className={`rounded-3xl border-2 p-3 flex flex-col justify-between min-h-[212px] shadow-sm transition-all ${
                  farmHealth.status === 'withered'
                    ? 'bg-stone-200/90 border-stone-400 text-stone-700'
                    : isReady && premInfo.tier >= 3
                      ? 'bg-gradient-to-b from-amber-50 via-pink-50 to-sky-50 border-amber-400 shadow-amber-200/80'
                      : isReady
                        ? 'bg-gradient-to-b from-amber-50 to-emerald-50 border-emerald-400 shadow-emerald-200/60'
                        : isNight
                          ? 'bg-slate-900/80 border-indigo-700/70 text-indigo-50'
                          : 'bg-gradient-to-b from-amber-50/95 to-orange-50/90 border-amber-300/90 text-stone-800'
                }`}
              >
                {/* Card Header */}
                <div className="flex items-start justify-between gap-1">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold truncate">{crop.name}</div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border ${expectedQuality.badgeClass}`}
                      >
                        見込み:{expectedQuality.label}
                      </span>
                      {isReady && premInfo.tier > 0 && (
                        <span
                          className={`text-[10px] font-black px-1.5 py-0.5 rounded-full border ${premInfo.badgeClass}`}
                        >
                          {premInfo.label} ×{premInfo.multiplier}
                        </span>
                      )}
                      {plot.witherPenalty && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
                          しおれ-1
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-0.5">
                    {plot.hasCompost && (
                      <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-md bg-amber-200 text-amber-900">
                        たい肥+10%
                      </span>
                    )}
                    {plot.hasNutritionDrink && (
                      <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-md bg-yellow-300 text-yellow-950">
                        ⚡×1.5
                      </span>
                    )}
                  </div>
                </div>

                {/* Crop Illustration */}
                <div className="my-1 flex items-center justify-center relative">
                  <CropArt
                    cropId={plot.cropId}
                    progress={progress}
                    health={farmHealth.status}
                    premiumTier={isReady ? premInfo.tier : 0}
                    isSleeping={isNight && farmHealth.status !== 'withered'}
                    size={80}
                  />
                </div>

                {/* Growth Bar & Premium Ripening Bar */}
                <div className="space-y-1.5">
                  {isReady ? (
                    <div>
                      <div className="flex justify-between text-[10px] font-extrabold tabular-nums mb-0.5">
                        <span className="text-amber-700">
                          {nextPrem
                            ? `🎵 熟成中 → ${nextPrem.label}`
                            : '👑 伝説プレミアム MAX!'}
                        </span>
                        <span className="text-stone-600">
                          {Math.floor(premPts)}/{MAX_PREMIUM_POINTS}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-amber-100 overflow-hidden border border-amber-300/80">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 via-pink-400 to-indigo-400 transition-all duration-300"
                          style={{ width: `${Math.max(4, premPct)}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex justify-between text-[10px] font-bold tabular-nums opacity-80 mb-0.5">
                        <span>{percent}%</span>
                        <span>
                          {Math.floor(plot.growthPoints).toLocaleString()} /{' '}
                          {crop.requiredPoints.toLocaleString()}pt
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-stone-200/90 overflow-hidden border border-stone-300/50">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            farmHealth.status === 'withered'
                              ? 'bg-stone-500'
                              : 'bg-gradient-to-r from-lime-400 to-emerald-500'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {farmHealth.status === 'withered' ? (
                    <button
                      type="button"
                      onClick={() => onClearWithered(plot.index)}
                      className="w-full py-1.5 rounded-xl bg-stone-700 hover:bg-stone-800 text-amber-200 text-xs font-extrabold flex items-center justify-center gap-1 active:scale-95"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      抜いてたい肥にする
                    </button>
                  ) : isReady ? (
                    <button
                      type="button"
                      onClick={() => onHarvest(plot.index)}
                      className="w-full py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-xs font-black shadow-sm flex items-center justify-center gap-1 active:scale-95 animate-pulse"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      収穫する！
                    </button>
                  ) : state.nutritionDrinksOwned > 0 && !plot.hasNutritionDrink ? (
                    <button
                      type="button"
                      onClick={() => onApplyNutritionDrink(plot.index)}
                      className="w-full py-1.5 rounded-xl bg-yellow-300 hover:bg-yellow-400 text-yellow-950 text-[11px] font-extrabold flex items-center justify-center gap-1 active:scale-95"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      栄養ドリンク ({state.nutritionDrinksOwned})
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}

          {/* Locked Plot Teaser */}
          {state.unlockedPlots < MAX_PLOTS && (
            <button
              type="button"
              onClick={onGoToShop}
              className={`rounded-3xl border-2 border-dashed p-4 min-h-[212px] flex flex-col items-center justify-center gap-1.5 opacity-75 hover:opacity-100 transition-opacity ${
                isNight
                  ? 'bg-slate-900/40 border-slate-700 text-slate-300'
                  : 'bg-stone-100/75 border-stone-300 text-stone-600'
              }`}
            >
              <Lock className="w-5 h-5" />
              <div className="text-xs font-extrabold">畑を拡張する</div>
              <div className="text-[10px]">
                現在 {state.unlockedPlots} / {MAX_PLOTS} マス
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
