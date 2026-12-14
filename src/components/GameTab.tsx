import React from 'react';
import { Coins, Gamepad2, Music, Play, Sparkles, Trophy } from 'lucide-react';
import { playSfx } from '../lib/sfx';

interface GameTabProps {
  isNight: boolean;
  bleConnected: boolean;
  bounceHighScore: number;
  coinJumpHighScore: number;
  marioClearedCodes: string[];
  onOpenBounce: () => void;
  onOpenMarioAdventure: () => void;
  onOpenCoinJump: () => void;
}

export const GameTab: React.FC<GameTabProps> = ({
  isNight,
  bleConnected,
  bounceHighScore,
  coinJumpHighScore,
  marioClearedCodes,
  onOpenBounce,
  onOpenMarioAdventure,
  onOpenCoinJump,
}) => {
  const clearedAll = marioClearedCodes.includes('3-5');

  return (
    <div className="space-y-3">
      {/* Header Banner */}
      <div
        className={`rounded-2xl border p-3.5 shadow-xs ${
          isNight
            ? 'bg-slate-900/85 border-indigo-700/70 text-indigo-50'
            : 'bg-white/90 border-amber-200 text-stone-800'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-indigo-500" />
            <div>
              <h2 className="text-sm font-black">ピアノ連動ミニゲーム</h2>
              <p className="text-[11px] opacity-75">
                遊んだ打鍵はそのまま畑の野菜とピノまるの成長になります！
              </p>
            </div>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
              bleConnected
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                : 'bg-amber-100 text-amber-800 border border-amber-300'
            }`}
          >
            {bleConnected ? '🎹 PX-S1100連携' : '📱 スマホ音源'}
          </span>
        </div>
      </div>

      {/* 1. Piano Bounce */}
      <button
        type="button"
        onClick={() => {
          playSfx('tap');
          onOpenBounce();
        }}
        className="w-full rounded-3xl bg-gradient-to-br from-indigo-500 via-purple-500 to-fuchsia-600 hover:from-indigo-600 hover:to-fuchsia-700 text-white p-4 shadow-md text-left active:scale-[0.98] transition-all"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center text-xl shadow-xs">
              🎵
            </span>
            <div>
              <div className="text-base font-black leading-tight">ぴあのポン！</div>
              <div className="text-[11px] text-indigo-100 font-bold">
                全20曲（最上級クラシック両手・お手本・伴奏）・🥁GMドラム
              </div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-black/25 text-amber-200 text-[11px] font-black flex items-center gap-1 shrink-0 tabular-nums">
            <Trophy className="w-3.5 h-3.5" />
            {bounceHighScore.toLocaleString()}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-black">
            <span className="px-2 py-0.5 rounded-full bg-white/20">📱 強制横画面</span>
            <span className="px-2 py-0.5 rounded-full bg-white/20">🎹 2オクターブ対応</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-400/30">🌱 練習モード</span>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-white text-indigo-700 text-xs font-black flex items-center gap-1 shrink-0 shadow-xs">
            <Play className="w-3.5 h-3.5 fill-current" />
            あそぶ
          </span>
        </div>
      </button>

      {/* 2. Mario Chord Adventure */}
      <button
        type="button"
        onClick={() => {
          playSfx('tap');
          onOpenMarioAdventure();
        }}
        className="w-full rounded-3xl bg-gradient-to-br from-rose-500 via-red-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 text-white p-4 shadow-md text-left active:scale-[0.98] transition-all"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center text-xl shadow-xs">
              🏰
            </span>
            <div>
              <div className="text-base font-black leading-tight">マリオ・コード冒険！</div>
              <div className="text-[11px] text-amber-100 font-bold">
                メジャー・マイナー・7thを2オクターブ鍵盤でマスター！
              </div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-black/25 text-amber-200 text-[11px] font-black shrink-0 tabular-nums">
            {clearedAll ? '👑 大魔王撃破' : `STAGE ${marioClearedCodes.length}/15`}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-black">
            <span className="px-2 py-0.5 rounded-full bg-white/20">📱 強制横画面</span>
            <span className="px-2 py-0.5 rounded-full bg-white/20">💡 鍵盤ガイドON/OFF</span>
            <span className="px-2 py-0.5 rounded-full bg-amber-300/30">🔥 全15面</span>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-white text-rose-600 text-xs font-black flex items-center gap-1 shrink-0 shadow-xs">
            <Play className="w-3.5 h-3.5 fill-current" />
            あそぶ
          </span>
        </div>
      </button>

      {/* 3. Mario Coin Jump */}
      <button
        type="button"
        onClick={() => {
          playSfx('tap');
          onOpenCoinJump();
        }}
        className="w-full rounded-3xl bg-gradient-to-br from-amber-400 via-yellow-500 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-amber-950 p-4 shadow-md text-left active:scale-[0.98] transition-all"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-10 h-10 rounded-2xl bg-white/40 flex items-center justify-center text-xl shadow-xs">
              🪙
            </span>
            <div>
              <div className="text-base font-black leading-tight">
                マリオジャンプ！コインコンボ
              </div>
              <div className="text-[11px] text-amber-950/80 font-bold">
                「シ → ミ」をテンポよく連打して30秒でハイスコア！
              </div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-amber-950/15 text-amber-950 text-[11px] font-black flex items-center gap-1 shrink-0 tabular-nums">
            <Coins className="w-3.5 h-3.5" />
            {coinJumpHighScore.toLocaleString()}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10px] font-black">
            <span className="px-2 py-0.5 rounded-full bg-white/40 flex items-center gap-1">
              <Music className="w-3 h-3" /> シ→ミ連打
            </span>
            <span className="px-2 py-0.5 rounded-full bg-white/40 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> 8bitドット絵
            </span>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-amber-950 text-amber-100 text-xs font-black flex items-center gap-1 shrink-0 shadow-xs">
            <Play className="w-3.5 h-3.5 fill-current" />
            あそぶ
          </span>
        </div>
      </button>
    </div>
  );
};
