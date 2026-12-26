import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Circle,
  Cookie,
  Heart,
  Lock,
  Mic,
  MicOff,
  Moon,
  Sparkles,
  Square,
  Ticket,
} from 'lucide-react';
import { QUALITY_MAP } from '../data/catalog';
import { FOODS, HOUSE_ITEM_MAP } from '../data/houseCatalog';
import { AFFINITY_LABEL, RARITY_STYLE, SPIRIT_MAP, SpiritSpecies } from '../data/spiritsCatalog';
import { EGG_SLOT_PRICES, ROOM_UPGRADE_TIERS } from '../lib/gameEngine';
import { MascotProgressInfo } from '../lib/mascot';
import { playSfx } from '../lib/sfx';
import { TimePowerInfo } from '../lib/timeCurve';
import {
  ExpressivenessBreakdown,
  FloatingParticle,
  GameState,
} from '../types/game';
import { MascotArt } from './MascotArt';
import { SpiritArt } from './SpiritArt';

interface HouseTabProps {
  state: GameState;
  timePower: TimePowerInfo;
  mascotProgress: MascotProgressInfo;
  mascotReacting: boolean;
  expressiveness: ExpressivenessBreakdown;
  damperPressed: boolean;
  isSpamming: boolean;
  lastNoteInfo: { note: number; velocity: number } | null;
  particles: FloatingParticle[];
  todayPracticeSeconds: number;
  isRecording: boolean;
  recordingElapsedMs: number;
  recordingNoteCount: number;
  recordingCount: number;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onGoToLog: () => void;
  onGoToDeco: () => void;
  onGoToGacha: () => void;
  micConnected: boolean;
  micLevel: number;
  micSensitivity: number;
  onChangeMicSensitivity: (val: number) => void;
  onDisconnectMic: () => void;
  onHatchEgg: (slotIndex: number) => {
    species: SpiritSpecies;
    isShiny: boolean;
    isNew: boolean;
    newStars: number;
  } | null;
  onUnlockEggSlot: () => void;
  onFeedResident: (
    target: 'pinomaru' | string,
    foodId: string
  ) => { isFavorite: boolean; gain: number } | null;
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

export const HouseTab: React.FC<HouseTabProps> = ({
  state,
  timePower,
  mascotProgress,
  mascotReacting,
  expressiveness,
  damperPressed,
  isSpamming,
  lastNoteInfo,
  particles,
  todayPracticeSeconds,
  isRecording,
  recordingElapsedMs,
  recordingNoteCount,
  recordingCount,
  onStartRecording,
  onStopRecording,
  onGoToLog,
  onGoToDeco,
  onGoToGacha,
  micConnected,
  micLevel,
  micSensitivity,
  onChangeMicSensitivity,
  onDisconnectMic,
  onHatchEgg,
  onUnlockEggSlot,
  onFeedResident,
}) => {
  const isNight = timePower.isSleepTime;
  const currentQualityInfo = QUALITY_MAP[expressiveness.rank];

  const [chatBubble, setChatBubble] = useState<{ speaker: string; text: string } | null>(null);
  const [feedTarget, setFeedTarget] = useState<'pinomaru' | string | null>(null);
  const [feedReaction, setFeedReaction] = useState<string | null>(null);
  const [hatchedModal, setHatchedModal] = useState<{
    species: SpiritSpecies;
    isShiny: boolean;
    isNew: boolean;
    newStars: number;
  } | null>(null);

  const wallpaper = HOUSE_ITEM_MAP[state.roomConfig.wallpaperId] || HOUSE_ITEM_MAP['wp_forest'];
  const floor = HOUSE_ITEM_MAP[state.roomConfig.floorId] || HOUSE_ITEM_MAP['fl_wood'];
  const roomTier =
    ROOM_UPGRADE_TIERS.find((t) => t.level === state.roomLevel) || ROOM_UPGRADE_TIERS[0];
  const activeFurniture = state.roomConfig.slots
    .slice(0, roomTier.slots)
    .map((id) => (id ? HOUSE_ITEM_MAP[id] : null))
    .filter(Boolean);

  const roomSpiritList = useMemo(
    () =>
      state.roomSpirits
        .map((id) => ({ owned: state.spirits[id], species: SPIRIT_MAP[id] }))
        .filter((x) => x.owned && x.species),
    [state.roomSpirits, state.spirits]
  );

  const isDarkWallpaper =
    wallpaper.id === 'wp_concert' ||
    wallpaper.id === 'wp_galaxy' ||
    wallpaper.id === 'wp_aquarium' ||
    wallpaper.id === 'wp_aurora_castle';

  const handleTapSpirit = (speciesId: string) => {
    const owned = state.spirits[speciesId];
    const spec = SPIRIT_MAP[speciesId];
    if (!owned || !spec) return;
    playSfx('pet');
    const line = spec.speeches[Math.floor(Math.random() * spec.speeches.length)];
    setChatBubble({ speaker: owned.nickname, text: line });
  };

  const handleTapPinomaruInRoom = () => {
    playSfx('pet');
    const lines =
      roomSpiritList.length > 0
        ? [
            `みんなと音楽ルームにいるのたのしいね♪`,
            `${roomSpiritList[0].owned.nickname}と仲良くなったよ！`,
            `おやつタイムにしようよ〜🍰`,
            `今日もピアノひいてお部屋をにぎやかにしよう！`,
          ]
        : [
            `ピアノを弾いて「音のタマゴ」をあたためよう🥚`,
            `ガチャで家具や着せ替えを集めてもようがえしよう！`,
            `おやつくれたらもっと仲良くなれるよ🍰`,
          ];
    setChatBubble({
      speaker: 'ピノまる',
      text: lines[Math.floor(Math.random() * lines.length)],
    });
  };

  const secIntoCurrent20m = Math.floor(todayPracticeSeconds % 1200);
  const secLeftForTicket = Math.max(1, 1200 - secIntoCurrent20m);
  const minLeftForTicket = Math.ceil(secLeftForTicket / 60);
  const ticketBarPct = Math.min(100, Math.round((secIntoCurrent20m / 1200) * 100));

  return (
    <div className="space-y-3">
      {/* Acoustic Piano Microphone Control Bar */}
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
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold opacity-75 shrink-0">音量</span>
            <div className="flex-1 h-2 rounded-full bg-violet-200/80 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 transition-all duration-75"
                style={{ width: `${Math.max(2, Math.round(micLevel * 100))}%` }}
              />
            </div>
          </div>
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

      {/* 🏡 Interactive Animal-Crossing × Tomodachi Music Room */}
      <div className="relative rounded-3xl border-2 border-amber-300 shadow-md overflow-hidden">
        {/* Particle overlay */}
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {particles.map((p) => (
            <span
              key={p.id}
              className="animate-float-up absolute bottom-1/3 font-extrabold select-none drop-shadow-sm"
              style={{
                left: `${p.x}%`,
                color: p.kind === 'droplet' ? '#fb7185' : p.kind === 'zzz' ? '#fde68a' : p.color,
                fontSize: p.kind === 'note' ? '1.35rem' : '1.05rem',
              }}
            >
              {p.kind === 'droplet' ? '💖' : p.label}
            </span>
          ))}
        </div>

        {/* Wallpaper Area */}
        <div
          className={`relative bg-gradient-to-b ${wallpaper.bgClass || 'from-amber-100 to-emerald-50'} px-3 pt-2.5 pb-1 min-h-[164px] flex flex-col justify-between`}
        >
          {/* Room Header Overlay */}
          <div className="flex items-center justify-between gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black backdrop-blur-xs border ${
                isDarkWallpaper
                  ? 'bg-black/45 text-amber-200 border-amber-400/40'
                  : 'bg-white/80 text-stone-800 border-amber-200'
              }`}
            >
              🏡 {roomTier.name}（家具 {activeFurniture.length}/{roomTier.slots}）
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  playSfx('tap');
                  setFeedTarget('pinomaru');
                }}
                className="px-2 py-0.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-[10px] font-black flex items-center gap-1 shadow-xs active:scale-95"
              >
                <Cookie className="w-3 h-3" />
                おやつ
              </button>
              <button
                type="button"
                onClick={onGoToDeco}
                className="px-2 py-0.5 rounded-full bg-amber-400 hover:bg-amber-500 text-amber-950 text-[10px] font-black shadow-xs active:scale-95"
              >
                もようがえ
              </button>
            </div>
          </div>

          {/* Tomodachi-style Speech Bubble */}
          {chatBubble && (
            <div className="mt-2 mx-auto max-w-[92%] rounded-2xl bg-white/95 border-2 border-amber-300 px-3 py-1.5 text-[11px] font-extrabold text-stone-800 shadow-sm text-center animate-bounce-in">
              <span className="text-amber-700 mr-1">{chatBubble.speaker}:</span>「{chatBubble.text}」
            </div>
          )}

          {/* Placed Furniture Row (grounded cleanly along the floor edge & tappable!) */}
          <div className="mt-3 flex flex-wrap items-end justify-center gap-2.5 min-h-[48px] translate-y-1">
            {activeFurniture.length === 0 ? (
              <span
                className={`text-[10px] font-bold opacity-70 pb-2 ${
                  isDarkWallpaper ? 'text-indigo-200' : 'text-stone-600'
                }`}
              >
                ガチャで集めた家具を「もようがえ」で飾ろう！
              </span>
            ) : (
              activeFurniture.map((item, idx) => (
                <button
                  key={`${item!.id}-${idx}`}
                  type="button"
                  onClick={() => {
                    playSfx('tap');
                    setChatBubble({
                      speaker: `${item!.emoji} ${item!.name}`,
                      text: item!.description,
                    });
                  }}
                  title={item!.name}
                  className="text-3xl leading-none drop-shadow-sm hover:scale-110 active:scale-95 transition-transform"
                >
                  {item!.emoji}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Floor Area with Dressed-up Pinomaru + Room Spirits */}
        <div
          className={`bg-gradient-to-b ${floor.bgClass || 'from-amber-200 to-amber-300'} px-3 py-2.5 border-t-2 border-black/10`}
        >
          <div className="flex items-end justify-around gap-1 flex-wrap">
            {/* Pinomaru in Room */}
            <button
              type="button"
              onClick={handleTapPinomaruInRoom}
              className="flex flex-col items-center active:scale-95 transition-transform"
            >
              <MascotArt
                stage={mascotProgress.stage.stage}
                mood={isNight ? 'sleeping' : mascotReacting ? 'happy' : 'normal'}
                size={72}
                bouncing={mascotReacting}
                outfit={state.pinomaruOutfit}
              />
              <span className="mt-0.5 px-2 py-0.5 rounded-full bg-white/85 text-stone-800 text-[9px] font-black shadow-2xs flex items-center gap-0.5">
                ピノまる <Heart className="w-2.5 h-2.5 text-rose-500 fill-rose-500" />
                {Math.floor(state.pinomaruFriendship / 100) + 1}
              </span>
            </button>

            {/* Room Member Spirits (up to 5) */}
            {roomSpiritList.map(({ owned, species }) => (
              <button
                key={species.id}
                type="button"
                onClick={() => handleTapSpirit(species.id)}
                className="flex flex-col items-center active:scale-95 transition-transform"
              >
                <SpiritArt
                  species={species}
                  isShiny={owned.isShiny}
                  size={54}
                  bouncing={mascotReacting}
                  sleeping={isNight}
                />
                <span className="mt-0.5 px-1.5 py-0.5 rounded-full bg-white/85 text-stone-800 text-[8.5px] font-extrabold max-w-[66px] truncate shadow-2xs">
                  {owned.isShiny ? '✨' : ''}
                  {owned.nickname}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-1.5 text-center text-[9.5px] font-bold text-stone-800/75">
            タップでおしゃべり♪ 演奏すると音符コイン＆タマゴがぐんぐん育つよ！
          </div>
        </div>
      </div>

      {/* 15-Minute Practice Gacha Ticket Progress Bar */}
      <div className="rounded-2xl bg-gradient-to-r from-amber-50 via-pink-50 to-sky-50 border border-amber-300 px-3 py-2 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Ticket className="w-4 h-4 text-rose-500 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="font-black text-stone-800 truncate">
              ガチャチケ：{state.gachaTickets}枚（練習20分ごとに+1枚！）
            </div>
            <div className="text-[10px] font-bold text-stone-500">
              次のチケまで あと約 {minLeftForTicket}分（本日 {Math.floor(todayPracticeSeconds / 60)}分練習）
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-amber-200/80 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-400 to-amber-500 transition-all duration-300"
                style={{ width: `${Math.max(3, ticketBarPct)}%` }}
              />
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onGoToGacha}
          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 text-white text-[11px] font-black shrink-0 shadow-xs active:scale-95"
        >
          ガチャへ
        </button>
      </div>

      {/* Sleep Time Notice */}
      {isNight && (
        <div className="rounded-2xl bg-indigo-950/90 border border-indigo-700 px-3.5 py-2.5 text-indigo-100 flex items-center gap-2.5 shadow-sm">
          <Moon className="w-5 h-5 text-amber-300 shrink-0" />
          <div className="text-xs leading-relaxed">
            <div className="font-extrabold text-amber-200">おやすみタイム（21:00〜翌5:59）</div>
            <div className="opacity-85">
              ピノまるもおんぷ精霊もぐっすり眠っています。朝6時から太陽パワー2.0倍で再スタート！
            </div>
          </div>
        </div>
      )}

      {/* 🥚 Sound Egg Incubator (3 Slots) */}
      <div
        className={`rounded-2xl border p-3 shadow-xs space-y-2.5 ${
          isNight
            ? 'bg-slate-900/80 border-indigo-700/70 text-indigo-50'
            : 'bg-white/90 border-amber-200 text-stone-800'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="text-xs font-black flex items-center gap-1.5">
            <span>🥚</span>
            音のタマゴ（弾き方で生まれる精霊が変わる！）
          </div>
          <span className="text-[10px] font-bold opacity-70">
            {state.unlockedEggSlots} / 3 枠
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {state.eggs.map((egg, idx) => {
            const unlocked = idx < state.unlockedEggSlots;
            if (!unlocked) {
              const price = EGG_SLOT_PRICES[idx + 1];
              const isNext = idx === state.unlockedEggSlots;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!isNext}
                  onClick={onUnlockEggSlot}
                  className={`rounded-2xl border-2 border-dashed p-2.5 flex flex-col items-center justify-center text-center gap-1 min-h-[126px] transition-all ${
                    isNext
                      ? 'border-amber-400 bg-amber-50/70 text-amber-950 hover:bg-amber-100 active:scale-95'
                      : 'border-stone-300 bg-stone-100/60 text-stone-400 cursor-not-allowed'
                  }`}
                >
                  <Lock className="w-4 h-4" />
                  <div className="text-[10px] font-black">タマゴ枠を拡張</div>
                  {price && (
                    <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-full bg-amber-300/90 text-amber-950 tabular-nums">
                      {price.toLocaleString()}G
                    </span>
                  )}
                </button>
              );
            }

            const pct = Math.min(100, Math.floor((egg.progress / egg.requiredPoints) * 100));
            const ready = egg.progress >= egg.requiredPoints;
            const avgExpr = egg.sampleCount > 0 ? egg.expressiveSum / egg.sampleCount : 0;
            const styleHint =
              egg.sampleCount < 5
                ? '弾いてあたためよう'
                : avgExpr >= 72
                  ? '👑 表現力系かも？'
                  : egg.chordNotes / Math.max(1, egg.highNotes + egg.lowNotes) >= 0.35
                    ? '🎶 和音系かも？'
                    : timePower.skyPhase === 'sunset' || timePower.skyPhase === 'dusk'
                      ? '🌇 夕暮れ系かも？'
                      : egg.lowNotes > egg.highNotes * 1.15
                        ? '🐻 低音系かも？'
                        : egg.highNotes > egg.lowNotes * 1.15
                          ? '✨ 高音系かも？'
                          : timePower.skyPhase === 'morning'
                            ? '☀️ 朝練系かも？'
                            : '☀️ バランス系';

            return (
              <div
                key={idx}
                className={`rounded-2xl border-2 p-2.5 flex flex-col items-center justify-between text-center min-h-[126px] ${
                  ready
                    ? 'bg-gradient-to-b from-amber-50 via-pink-50 to-sky-50 border-amber-400 shadow-sm'
                    : isNight
                      ? 'bg-slate-800/80 border-indigo-700'
                      : 'bg-amber-50/70 border-amber-200'
                }`}
              >
                <div className={`text-3xl leading-none ${ready ? 'animate-bounce' : ''}`}>
                  {ready ? '🐣' : '🥚'}
                </div>
                <div className="text-[9.5px] font-bold opacity-80 leading-tight">{styleHint}</div>

                {ready ? (
                  <button
                    type="button"
                    onClick={() => {
                      const res = onHatchEgg(idx);
                      if (res) setHatchedModal(res);
                    }}
                    className="w-full py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-rose-500 text-white text-[10.5px] font-black shadow-xs animate-pulse active:scale-95"
                  >
                    ✨ かえす！
                  </button>
                ) : (
                  <div className="w-full">
                    <div className="text-[9px] font-black tabular-nums mb-0.5">
                      {pct}% <span className="opacity-70">({Math.floor(egg.progress)}/{egg.requiredPoints})</span>
                    </div>
                    <div className="h-2 rounded-full bg-stone-200 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-400 to-emerald-500 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Performance Monitor & One-Tap MIDI Recording */}
      <div
        className={`rounded-2xl border p-3 shadow-xs backdrop-blur-sm ${
          isNight
            ? 'bg-slate-900/75 border-indigo-700/60 text-indigo-50'
            : 'bg-white/85 border-amber-200 text-stone-800'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold opacity-70">現在の表現力（レア精霊＆コインUP！）</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-black border ${currentQualityInfo.badgeClass}`}
              >
                {currentQualityInfo.label}
              </span>
              <span className="text-lg font-black tabular-nums">
                {expressiveness.total}
                <span className="text-xs font-semibold opacity-65"> / 100点</span>
              </span>
            </div>
          </div>

          <div className="text-right text-[11px] space-y-1">
            <span
              className={`inline-block px-2 py-0.5 rounded-md font-bold ${
                damperPressed
                  ? 'bg-sky-500 text-white'
                  : isNight
                    ? 'bg-slate-800 text-slate-400'
                    : 'bg-stone-100 text-stone-500'
              }`}
            >
              ペダル {damperPressed ? 'ON' : 'OFF'}
            </span>
            <div className="opacity-75 font-mono">
              {lastNoteInfo
                ? `♪ ${formatMidiNote(lastNoteInfo.note)} / 強さ ${lastNoteInfo.velocity}`
                : '鍵盤を弾くと育ちます'}
            </div>
          </div>
        </div>

        {isSpamming && (
          <div className="mt-2 rounded-xl bg-amber-100 border border-amber-300 px-2.5 py-1.5 text-xs font-bold text-amber-900 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            同じ鍵盤の連打を検知中（成長×0.1倍）。いろいろな音で弾いてみよう！
          </div>
        )}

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

      {/* 🍰 Tomodachi-style Feed Modal */}
      {feedTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-3"
          onClick={() => setFeedTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-amber-50 border-2 border-amber-300 p-4 space-y-3 max-h-[82dvh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-stone-800">🍰 だれにおやつをあげる？</h3>
              <button
                type="button"
                onClick={() => setFeedTarget(null)}
                className="px-2.5 py-1 rounded-full bg-amber-200 text-xs font-bold text-stone-700"
              >
                閉じる
              </button>
            </div>

            {/* Resident Picker */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => {
                  setFeedTarget('pinomaru');
                  setFeedReaction(null);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-black shrink-0 border ${
                  feedTarget === 'pinomaru'
                    ? 'bg-amber-400 text-amber-950 border-amber-500'
                    : 'bg-white text-stone-700 border-amber-200'
                }`}
              >
                🎹 ピノまる
              </button>
              {roomSpiritList.map(({ owned, species }) => (
                <button
                  key={species.id}
                  type="button"
                  onClick={() => {
                    setFeedTarget(species.id);
                    setFeedReaction(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black shrink-0 border ${
                    feedTarget === species.id
                      ? 'bg-amber-400 text-amber-950 border-amber-500'
                      : 'bg-white text-stone-700 border-amber-200'
                  }`}
                >
                  {owned.nickname}
                </button>
              ))}
            </div>

            {/* Live Friendship Progress + Reaction inside Modal */}
            {(() => {
              const curFriend =
                feedTarget === 'pinomaru'
                  ? state.pinomaruFriendship
                  : state.spirits[feedTarget]?.friendship ?? 0;
              const lv = Math.floor(curFriend / 100) + 1;
              const pct = curFriend >= 1000 ? 100 : curFriend % 100;
              return (
                <div className="rounded-2xl bg-white border border-amber-200 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-black">
                    <span className="text-rose-600 flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 fill-rose-500" />
                      なかよし Lv.{lv} {curFriend >= 1000 ? '(MAX!)' : ''}
                    </span>
                    <span className="text-[10px] text-stone-500 tabular-nums">
                      {curFriend >= 1000 ? '1000 / 1000' : `次のLvまであと ${100 - pct}`}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-rose-100 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-rose-400 to-amber-400 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {feedReaction && (
                    <div className="text-xs font-extrabold text-amber-900 bg-amber-100/90 rounded-xl px-2.5 py-1.5 text-center animate-bounce-in">
                      {feedReaction}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Food Grid */}
            <div className="grid grid-cols-2 gap-2">
              {FOODS.map((food) => {
                const qty = state.foods[food.id] || 0;
                return (
                  <button
                    key={food.id}
                    type="button"
                    disabled={qty <= 0}
                    onClick={() => {
                      const res = onFeedResident(feedTarget, food.id);
                      if (res) {
                        const speaker =
                          feedTarget === 'pinomaru'
                            ? 'ピノまる'
                            : state.spirits[feedTarget]?.nickname || '';
                        const text = res.isFavorite
                          ? `うわ〜っ！${food.name}だいすき！！😍 (+${res.gain})`
                          : `${food.name}おいしい〜！ありがとう😋 (+${res.gain})`;
                        setFeedReaction(`${speaker}「${text}」`);
                        setChatBubble({ speaker, text });
                      }
                    }}
                    className={`rounded-2xl border p-2.5 text-left flex items-center gap-2 transition-all ${
                      qty > 0
                        ? 'bg-white border-amber-200 hover:bg-amber-100/70 active:scale-95'
                        : 'bg-stone-100 border-stone-200 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <span className="text-2xl">{food.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-extrabold text-stone-800 truncate">
                        {food.name}
                      </div>
                      <div className="text-[10px] font-bold text-rose-600">
                        所持: {qty}個
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 🐣 Egg Hatch Celebration Modal */}
      {hatchedModal && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setHatchedModal(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-amber-50 via-white to-pink-50 border-4 border-amber-400 p-5 text-center space-y-3 shadow-2xl animate-bounce-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-400 text-amber-950 text-xs font-black">
              <Sparkles className="w-3.5 h-3.5" />
              {hatchedModal.isNew
                ? 'あたらしいおんぷ精霊が誕生！'
                : `★${hatchedModal.newStars} にパワーアップ！`}
            </div>

            <div className="flex justify-center py-2">
              <SpiritArt
                species={hatchedModal.species}
                isShiny={hatchedModal.isShiny}
                size={112}
                bouncing
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-center gap-1.5">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                    RARITY_STYLE[hatchedModal.species.rarity].badgeClass
                  }`}
                >
                  {hatchedModal.species.rarity}
                </span>
                {hatchedModal.isShiny && (
                  <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-pink-500 to-amber-500 text-white text-[10px] font-black">
                    ✨ キラ色違い！
                  </span>
                )}
              </div>
              <h3 className="text-lg font-black text-stone-800">{hatchedModal.species.name}</h3>
              <p className="text-[11px] font-bold text-stone-500">
                {AFFINITY_LABEL[hatchedModal.species.affinity]} ・ {hatchedModal.species.personality}
              </p>
              <p className="text-xs text-stone-700 pt-1">{hatchedModal.species.description}</p>
            </div>

            <button
              type="button"
              onClick={() => setHatchedModal(null)}
              className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-sm font-black shadow-sm active:scale-95"
            >
              やったー！
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
