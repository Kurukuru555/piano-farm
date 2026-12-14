import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  FastForward,
  Lock,
  Music,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { playPreviewTone } from '../lib/soundSynth';

interface DebugPanelProps {
  debugMinutes: number | null;
  currentMinutesOfDay: number;
  damperPressed: boolean;
  onSetDebugMinutes: (minutes: number | null) => void;
  onSimulateNote: (note: number, velocity: number) => void;
  onSimulateChord: (notes: number[], velocity: number) => void;
  onSimulateDamper: (pressed: boolean) => void;
  onSimulate100: (expressive: boolean) => void;
  onAdvance24Hours: () => void;
  onAddDebugExp: (amount: number) => void;
  onAddDebugCoins: (amount: number) => void;
}

// Two octaves around Middle C (C3=48 .. B4=71) to test Left (<60) and Right (>=60) hands
const WHITE_KEYS = [
  { note: 48, label: 'C3' },
  { note: 50, label: 'D3' },
  { note: 52, label: 'E3' },
  { note: 53, label: 'F3' },
  { note: 55, label: 'G3' },
  { note: 57, label: 'A3' },
  { note: 59, label: 'B3' },
  { note: 60, label: 'C4' },
  { note: 62, label: 'D4' },
  { note: 64, label: 'E4' },
  { note: 65, label: 'F4' },
  { note: 67, label: 'G4' },
  { note: 69, label: 'A4' },
  { note: 71, label: 'B4' },
];

const BLACK_KEYS = [
  { note: 49, afterWhiteIdx: 0 },
  { note: 51, afterWhiteIdx: 1 },
  { note: 54, afterWhiteIdx: 3 },
  { note: 56, afterWhiteIdx: 4 },
  { note: 58, afterWhiteIdx: 5 },
  { note: 61, afterWhiteIdx: 7 },
  { note: 63, afterWhiteIdx: 8 },
  { note: 66, afterWhiteIdx: 10 },
  { note: 68, afterWhiteIdx: 11 },
  { note: 70, afterWhiteIdx: 12 },
];

const DEBUG_PASSCODE = '5896';

export const DebugPanel: React.FC<DebugPanelProps> = ({
  debugMinutes,
  currentMinutesOfDay,
  damperPressed,
  onSetDebugMinutes,
  onSimulateNote,
  onSimulateChord,
  onSimulateDamper,
  onSimulate100,
  onAdvance24Hours,
  onAddDebugExp,
  onAddDebugCoins,
}) => {
  const [open, setOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [passInput, setPassInput] = useState('');
  const [passError, setPassError] = useState(false);
  const [velocity, setVelocity] = useState(85);
  const [randomVelocity, setRandomVelocity] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passInput.trim() === DEBUG_PASSCODE) {
      setUnlocked(true);
      setPassInput('');
      setPassError(false);
    } else {
      setPassError(true);
      setPassInput('');
    }
  };

  const handleLock = () => {
    setUnlocked(false);
    setOpen(false);
    setPassInput('');
    setPassError(false);
  };

  const sliderVal =
    debugMinutes !== null
      ? debugMinutes
      : Math.max(360, Math.min(1380, currentMinutesOfDay));

  const formatSliderTime = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  };

  const getVel = () => {
    if (!randomVelocity) return velocity;
    return Math.max(25, Math.min(125, Math.round(velocity + (Math.random() - 0.5) * 60)));
  };

  const handleKeyPress = (note: number) => {
    const v = getVel();
    onSimulateNote(note, v);
    if (soundEnabled) playPreviewTone(note, v, damperPressed);
  };

  const handleChord = (notes: number[]) => {
    const v = getVel();
    onSimulateChord(notes, v);
    if (soundEnabled) {
      notes.forEach((n) => playPreviewTone(n, v, damperPressed));
    }
  };

  return (
    <div className="mt-4 rounded-2xl border border-stone-300/90 bg-stone-900/90 text-stone-100 shadow-md overflow-hidden">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          setPassError(false);
        }}
        className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold hover:bg-stone-800/80 transition-colors"
      >
        <span className="flex items-center gap-2">
          {unlocked ? (
            <Wrench className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <Lock className="w-3.5 h-3.5 text-stone-400" />
          )}
          デバッグ・テスト用パネル
        </span>
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {open && !unlocked && (
        <form
          onSubmit={handleUnlockSubmit}
          className="px-3.5 pb-4 pt-3 border-t border-stone-700/80 text-xs space-y-2.5"
        >
          <div className="flex items-center gap-1.5 text-stone-300 font-bold">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            パスコードを入力してください
          </div>
          <div className="flex items-center gap-2">
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={8}
              value={passInput}
              onChange={(e) => {
                setPassInput(e.target.value);
                if (passError) setPassError(false);
              }}
              placeholder="パスコード"
              autoComplete="off"
              className="flex-1 rounded-xl bg-stone-800 border border-stone-600 px-3 py-2 text-sm text-white tracking-widest focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-black text-xs shrink-0 active:scale-95"
            >
              解除
            </button>
          </div>
          {passError && (
            <div className="text-[11px] font-bold text-rose-400">
              パスコードが違います
            </div>
          )}
        </form>
      )}

      {open && unlocked && (
        <div className="px-3.5 pb-4 pt-2 space-y-3.5 border-t border-stone-700/80 text-xs">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleLock}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-[10px] font-bold text-stone-300"
            >
              <Lock className="w-3 h-3" />
              ロックして閉じる
            </button>
          </div>
          {/* 1. Onscreen Piano Keyboard */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="font-bold text-amber-300 flex items-center gap-1">
                <Music className="w-3.5 h-3.5" />
                テスト鍵盤（左:C3-B3 / 右:C4-B4）
              </span>
              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-800 text-[10px] font-bold text-stone-300"
              >
                {soundEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                音 {soundEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Piano Keys */}
            <div className="relative h-24 select-none touch-manipulation">
              <div className="grid grid-cols-14 h-full gap-[1px] bg-stone-700 p-[1px] rounded-lg overflow-hidden">
                {WHITE_KEYS.map((k) => (
                  <button
                    key={k.note}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleKeyPress(k.note);
                    }}
                    className={`h-full flex flex-col justify-end items-center pb-1 text-[8px] font-bold rounded-b-sm active:bg-emerald-200 transition-colors ${
                      k.note === 60
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-white text-stone-500'
                    }`}
                  >
                    {k.label}
                  </button>
                ))}
              </div>

              {/* Black Keys Overlay */}
              {BLACK_KEYS.map((bk) => {
                const leftPct = ((bk.afterWhiteIdx + 1) / WHITE_KEYS.length) * 100;
                return (
                  <button
                    key={bk.note}
                    type="button"
                    aria-label={`MIDI ${bk.note}`}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleKeyPress(bk.note);
                    }}
                    style={{ left: `calc(${leftPct}% - 2.6%)`, width: '5.2%' }}
                    className="absolute top-[1px] h-[58%] bg-stone-900 hover:bg-stone-800 active:bg-emerald-600 rounded-b-sm border border-stone-700 z-10 shadow-sm"
                  />
                );
              })}
            </div>

            {/* Chord / Pedal / Velocity controls */}
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleChord([48, 55, 60, 64, 67])}
                className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-bold text-[11px] active:scale-95"
              >
                両手C和音
              </button>
              <button
                type="button"
                onClick={() => handleChord([53, 57, 60, 65, 69])}
                className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-bold text-[11px] active:scale-95"
              >
                両手F和音
              </button>
              <button
                type="button"
                onClick={() => handleChord([55, 59, 62, 65, 67])}
                className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-bold text-[11px] active:scale-95"
              >
                両手G7
              </button>
              <button
                type="button"
                onClick={() => onSimulateDamper(!damperPressed)}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] active:scale-95 ${
                  damperPressed
                    ? 'bg-sky-500 text-white'
                    : 'bg-stone-700 text-stone-200 hover:bg-stone-600'
                }`}
              >
                ペダル {damperPressed ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="mt-2 flex items-center gap-2 text-[11px]">
              <span className="text-stone-400 shrink-0">強さ: {velocity}</span>
              <input
                type="range"
                min={15}
                max={127}
                value={velocity}
                onChange={(e) => setVelocity(Number(e.target.value))}
                className="flex-1 accent-amber-400"
              />
              <label className="flex items-center gap-1 shrink-0 cursor-pointer">
                <input
                  type="checkbox"
                  checked={randomVelocity}
                  onChange={(e) => setRandomVelocity(e.target.checked)}
                  className="accent-amber-400"
                />
                強弱ゆらぎ
              </label>
            </div>
          </div>

          {/* 2. +100 Keystrokes */}
          <div className="pt-2 border-t border-stone-800 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onSimulate100(true)}
              className="flex-1 py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black active:scale-95"
            >
              +100打鍵（表現力あり）
            </button>
            <button
              type="button"
              onClick={() => onSimulate100(false)}
              className="py-2 px-3 rounded-xl bg-stone-700 hover:bg-stone-600 text-stone-100 font-bold active:scale-95"
            >
              +100打鍵（棒弾き）
            </button>
          </div>

          {/* 3. Time Slider (6:00 - 23:00) */}
          <div className="pt-2 border-t border-stone-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-300 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                時刻変更テスト（6:00〜23:00）
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-amber-200">
                  {formatSliderTime(sliderVal)}
                </span>
                {debugMinutes !== null && (
                  <button
                    type="button"
                    onClick={() => onSetDebugMinutes(null)}
                    className="px-2 py-0.5 rounded-md bg-stone-700 hover:bg-stone-600 text-[10px] font-bold"
                  >
                    実時刻に戻す
                  </button>
                )}
              </div>
            </div>
            <input
              type="range"
              min={360}
              max={1380}
              step={5}
              value={sliderVal}
              onChange={(e) => onSetDebugMinutes(Number(e.target.value))}
              className="w-full accent-amber-400"
            />
            <div className="flex justify-between text-[10px] text-stone-400">
              <span>6:00 (×2.0)</span>
              <span>15:00 (×2.0)</span>
              <span>20:00 (×1.0)</span>
              <span>21:00〜 (×0.0)</span>
            </div>
          </div>

          {/* 4. +24 Hours Wither Test & Mascot EXP Test */}
          <div className="pt-2 border-t border-stone-800 space-y-2">
            <button
              type="button"
              onClick={onAdvance24Hours}
              className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold flex items-center justify-center gap-1.5 active:scale-95"
            >
              <FastForward className="w-4 h-4" />
              +24時間経過（枯れ判定テスト）
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onAddDebugExp(5000)}
                className="flex-1 py-2 px-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold active:scale-95"
              >
                +5,000 EXP（進化テスト）
              </button>
              <button
                type="button"
                onClick={() => onAddDebugExp(50000)}
                className="flex-1 py-2 px-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-extrabold active:scale-95"
              >
                +50,000 EXP（大幅進化）
              </button>
              <button
                type="button"
                onClick={() => onAddDebugCoins(10000)}
                className="py-2 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-black active:scale-95"
              >
                +10,000G
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
