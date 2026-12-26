import React from 'react';
import {
  Bluetooth,
  BluetoothConnected,
  Coins,
  Flame,
  HelpCircle,
  Lightbulb,
  LightbulbOff,
  Mic,
  Moon,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
  Loader2,
} from 'lucide-react';
import { TimePowerInfo } from '../lib/timeCurve';

interface HeaderProps {
  bleConnected: boolean;
  bleConnecting: boolean;
  bleDeviceName: string | null;
  micConnected: boolean;
  onConnectBle: () => void;
  onDisconnectBle: () => void;
  timePower: TimePowerInfo;
  coins: number;
  streakDays: number;
  isDebugTime: boolean;
  wakeLockEnabled: boolean;
  wakeLockActive: boolean;
  wakeLockSupported: boolean;
  onToggleWakeLock: () => void;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  onOpenHelp: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  bleConnected,
  bleConnecting,
  bleDeviceName,
  micConnected,
  onConnectBle,
  onDisconnectBle,
  timePower,
  coins,
  streakDays,
  isDebugTime,
  wakeLockEnabled,
  wakeLockActive,
  wakeLockSupported,
  onToggleWakeLock,
  sfxEnabled,
  onToggleSfx,
  onOpenHelp,
}) => {
  const isNight = timePower.isSleepTime;

  return (
    <header className="sticky top-0 z-30 px-3 pt-2.5 pb-2">
      <div
        className={`rounded-2xl border shadow-sm backdrop-blur-md px-3.5 py-2.5 transition-colors ${
          isNight
            ? 'bg-slate-900/85 border-indigo-700/60 text-indigo-50'
            : 'bg-amber-50/90 border-amber-200/90 text-stone-800'
        }`}
      >
        {/* Top Row: App title + BLE Connect Button */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xl leading-none">🎹</span>
            <div className="min-w-0">
              <h1 className="text-sm font-extrabold tracking-tight truncate">
                ぴのまるの音楽ハウス
              </h1>
              <p
                className={`text-[10px] truncate ${
                  isNight ? 'text-indigo-300' : 'text-stone-500'
                }`}
              >
                {micConnected ? '🎤 アコースティックマイク' : 'PX-S1100 BLE-MIDI'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={bleConnected || micConnected ? onDisconnectBle : onConnectBle}
            disabled={bleConnecting}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 shrink-0 ${
              bleConnected
                ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                : micConnected
                  ? 'bg-violet-600 text-white shadow-sm shadow-violet-500/30'
                  : bleConnecting
                    ? 'bg-sky-200 text-sky-800'
                    : 'bg-sky-500 hover:bg-sky-600 text-white shadow-sm shadow-sky-500/30'
            }`}
          >
            {bleConnecting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                接続中…
              </>
            ) : bleConnected ? (
              <>
                <BluetoothConnected className="w-3.5 h-3.5" />
                <span className="max-w-[110px] truncate">
                  {bleDeviceName || '接続済み'}
                </span>
              </>
            ) : micConnected ? (
              <>
                <Mic className="w-3.5 h-3.5" />
                <span>マイク入力中</span>
              </>
            ) : (
              <>
                <Bluetooth className="w-3.5 h-3.5" />
                ピアノ接続
              </>
            )}
          </button>
        </div>

        {/* Middle Row: Sun Power Multiplier & Countdown */}
        <div
          className={`mt-2 flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 ${
            isNight
              ? 'bg-indigo-950/90 border border-indigo-800/70'
              : timePower.skyPhase === 'sunset' || timePower.skyPhase === 'dusk'
                ? 'bg-orange-100/85 border border-orange-200'
                : 'bg-yellow-100/80 border border-amber-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {isNight ? (
              <Moon className="w-4 h-4 text-amber-300 shrink-0" />
            ) : timePower.skyPhase === 'sunset' || timePower.skyPhase === 'dusk' ? (
              <Sunset className="w-4 h-4 text-orange-500 shrink-0" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500 shrink-0" />
            )}
            <div className="flex items-baseline gap-1.5">
              <span className="text-[11px] font-semibold opacity-80">太陽パワー</span>
              <span
                className={`text-base font-black tabular-nums ${
                  isNight
                    ? 'text-indigo-300'
                    : timePower.multiplier >= 1.5
                      ? 'text-amber-600'
                      : 'text-orange-600'
                }`}
              >
                ×{timePower.multiplier.toFixed(2)}倍
              </span>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] font-bold tabular-nums leading-tight">
              {timePower.remainingTo21Text}
            </div>
            <div className="text-[10px] opacity-70 tabular-nums">
              現在 {timePower.formattedTime}
              {isDebugTime && ' (テスト時刻)'}
            </div>
          </div>
        </div>

        {/* Bottom Row: Coins, Help, SFX, Wake Lock & Streak (wraps cleanly on narrow phones) */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 text-xs font-bold">
          <div
            className={`flex items-center gap-1 px-2 py-1 rounded-lg ${
              isNight ? 'bg-slate-800 text-amber-300' : 'bg-amber-100/90 text-amber-900'
            }`}
          >
            <Coins className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="tabular-nums">{coins.toLocaleString()} G</span>
          </div>

          <div className="flex items-center gap-1 flex-wrap justify-end">
            <button
              type="button"
              onClick={onOpenHelp}
              title="あそびかたを見る"
              className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-extrabold transition-all active:scale-95 ${
                isNight
                  ? 'bg-indigo-900 text-amber-200 border border-indigo-700'
                  : 'bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200'
              }`}
            >
              <HelpCircle className="w-3 h-3 text-emerald-600 shrink-0" />
              <span>あそびかた</span>
            </button>

            <button
              type="button"
              onClick={onToggleSfx}
              title="操作時の効果音（SE）をON/OFFします"
              className={`flex items-center gap-0.5 px-1.5 py-1 rounded-lg text-[10.5px] font-extrabold transition-all active:scale-95 ${
                sfxEnabled
                  ? 'bg-sky-100 text-sky-800 border border-sky-300'
                  : isNight
                    ? 'bg-slate-800 text-slate-400'
                    : 'bg-stone-200/80 text-stone-500'
              }`}
            >
              {sfxEnabled ? (
                <Volume2 className="w-3 h-3 text-sky-600" />
              ) : (
                <VolumeX className="w-3 h-3" />
              )}
              <span>音</span>
            </button>

            {wakeLockSupported && (
              <button
                type="button"
                onClick={onToggleWakeLock}
                title="練習中に画面が消えないように常時点灯します"
                className={`flex items-center gap-0.5 px-1.5 py-1 rounded-lg text-[10.5px] font-extrabold transition-all active:scale-95 ${
                  wakeLockEnabled
                    ? wakeLockActive
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border border-amber-300'
                    : isNight
                      ? 'bg-slate-800 text-slate-400'
                      : 'bg-stone-200/80 text-stone-500'
                }`}
              >
                {wakeLockEnabled ? (
                  <Lightbulb className="w-3 h-3 text-amber-500" />
                ) : (
                  <LightbulbOff className="w-3 h-3" />
                )}
                <span>点灯</span>
              </button>
            )}

            <div
              className={`flex items-center gap-0.5 px-2 py-1 rounded-lg ${
                isNight ? 'bg-slate-800 text-orange-300' : 'bg-orange-100/80 text-orange-900'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-orange-500" />
              <span className="tabular-nums">{streakDays}日</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
