import React from 'react';
import {
  AlertTriangle,
  Bluetooth,
  BluetoothConnected,
  Cable,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Monitor,
  Smartphone,
  X,
  XCircle,
} from 'lucide-react';
import { ConnectionProgress, getMidiEnvironmentStatus } from '../lib/bleMidi';

interface BleConnectModalProps {
  connected: boolean;
  connecting: boolean;
  deviceName: string | null;
  progress: ConnectionProgress;
  error: string | null;
  midiPacketCount: number;
  lastNoteInfo: { note: number; velocity: number } | null;
  onConnectAndroidBle: () => void;
  onConnectWsBridge: () => void;
  onConnectWebMidi: () => void;
  onDisconnect: () => void;
  micConnected: boolean;
  micError: string | null;
  onConnectMic: () => void;
  onDisconnectMic: () => void;
  onClose: () => void;
}

export const BleConnectModal: React.FC<BleConnectModalProps> = ({
  connected,
  connecting,
  deviceName,
  progress,
  error,
  midiPacketCount,
  lastNoteInfo,
  onConnectAndroidBle,
  onConnectWsBridge,
  onConnectWebMidi,
  onDisconnect,
  micConnected,
  micError,
  onConnectMic,
  onDisconnectMic,
  onClose,
}) => {
  const env = getMidiEnvironmentStatus();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-amber-50 border-2 border-amber-200 shadow-xl p-4 max-h-[88dvh] overflow-y-auto space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-amber-200">
          <div className="flex items-center gap-2">
            {connected ? (
              <BluetoothConnected className="w-5 h-5 text-emerald-600" />
            ) : (
              <Bluetooth className="w-5 h-5 text-sky-600" />
            )}
            <h2 className="text-base font-extrabold text-stone-800">
              PX-S1100 Bluetooth MIDI接続
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-amber-100 text-stone-600 hover:bg-amber-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Environment Diagnostic */}
        <div className="rounded-2xl bg-white border border-amber-200/80 p-3 space-y-1.5 text-xs">
          <div className="font-extrabold text-stone-700 mb-1">接続環境チェック</div>
          <div className="flex items-center justify-between">
            <span>HTTPS / localhost（Web Bluetooth必須）</span>
            {env.isSecureContext ? (
              <span className="flex items-center gap-1 text-emerald-600 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> OK
              </span>
            ) : (
              <span className="flex items-center gap-1 text-rose-600 font-bold">
                <XCircle className="w-3.5 h-3.5" /> NG（HTTP）
              </span>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span>Web Bluetooth API</span>
            {env.hasWebBluetooth ? (
              <span className="flex items-center gap-1 text-emerald-600 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> 対応
              </span>
            ) : (
              <span className="flex items-center gap-1 text-rose-600 font-bold">
                <XCircle className="w-3.5 h-3.5" /> 非対応
              </span>
            )}
          </div>
        </div>

        {/* Live Status Box */}
        <div
          className={`rounded-2xl border p-3 text-xs ${
            connected
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : error
                ? 'bg-rose-50 border-rose-300 text-rose-950'
                : 'bg-sky-50 border-sky-200 text-sky-950'
          }`}
        >
          <div className="flex items-center gap-2 font-extrabold">
            {connecting ? (
              <Loader2 className="w-4 h-4 animate-spin text-sky-600 shrink-0" />
            ) : connected ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : error ? (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <Bluetooth className="w-4 h-4 text-sky-600 shrink-0" />
            )}
            <span>
              {connected
                ? `接続中：${deviceName || 'BLE-MIDI ピアノ'}`
                : progress.message}
            </span>
          </div>

          {connected && (
            <div className="mt-2 pt-2 border-t border-emerald-200 flex items-center justify-between font-bold">
              <span>受信MIDIイベント数: {midiPacketCount}</span>
              <span className="font-mono">
                {lastNoteInfo
                  ? `最新: Note ${lastNoteInfo.note} (強さ ${lastNoteInfo.velocity})`
                  : '鍵盤を1音弾いて確認！'}
              </span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5">
          {connected ? (
            <button
              type="button"
              onClick={onDisconnect}
              className="w-full py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-extrabold active:scale-95"
            >
              接続を解除する
            </button>
          ) : (
            <>
              {/* Android Chrome Direct Web Bluetooth */}
              <button
                type="button"
                disabled={connecting || !env.hasWebBluetooth}
                onClick={onConnectAndroidBle}
                className="w-full py-3 px-4 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:bg-stone-300 text-white text-xs font-black flex items-center justify-center gap-2 shadow-sm active:scale-95"
              >
                <Smartphone className="w-4 h-4" />
                ① Android Chrome 直接接続（WU-BT10 MIDI）
              </button>

              {/* Windows PC Python Bridge */}
              <button
                type="button"
                disabled={connecting}
                onClick={onConnectWsBridge}
                className="w-full py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-500 disabled:bg-stone-300 text-amber-950 text-xs font-black flex items-center justify-center gap-2 shadow-sm active:scale-95"
              >
                <Monitor className="w-4 h-4" />
                ② Windows PC用 Pythonブリッジ接続 (ws://localhost:8765)
              </button>

              {env.hasWebMidi && (
                <button
                  type="button"
                  disabled={connecting}
                  onClick={onConnectWebMidi}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-stone-300 text-white text-xs font-extrabold flex items-center justify-center gap-2 active:scale-95"
                >
                  <Cable className="w-4 h-4" />
                  ③ Web MIDI接続（USBケーブル接続時）
                </button>
              )}
            </>
          )}
        </div>

        {/* Acoustic Piano Microphone Section */}
        <div className="rounded-2xl bg-violet-50/90 border border-violet-200 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-black text-violet-950">
              <Mic className="w-4 h-4 text-violet-600 shrink-0" />
              アコースティックピアノ（マイク入力）
            </div>
            {micConnected && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black">
                入力中
              </span>
            )}
          </div>
          <p className="text-[11px] text-violet-900/80 leading-relaxed">
            Bluetooth不要！スマホのマイクで生ピアノの音を聞き取り、
            <span className="font-extrabold">野菜育成・ピノまる成長・練習記録</span>
            に反映します（ミニゲーム・MIDI録音には反応しません）。
          </p>
          {micError && (
            <div className="rounded-xl bg-rose-100 border border-rose-300 px-2.5 py-1.5 text-[11px] font-bold text-rose-800">
              {micError}
            </div>
          )}
          {micConnected ? (
            <button
              type="button"
              onClick={onDisconnectMic}
              className="w-full py-2.5 px-4 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-black flex items-center justify-center gap-2 active:scale-95"
            >
              <MicOff className="w-4 h-4" />
              マイク入力を停止する
            </button>
          ) : (
            <button
              type="button"
              disabled={connecting}
              onClick={async () => {
                await onConnectMic();
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:bg-stone-300 text-white text-xs font-black flex items-center justify-center gap-2 shadow-sm active:scale-95"
            >
              <Mic className="w-4 h-4" />
              🎤 マイク入力をはじめる（生ピアノ対応）
            </button>
          )}
        </div>

        {/* Windows Bridge Quick Command */}
        <div className="rounded-2xl bg-stone-900 text-stone-100 p-3 text-[11px] space-y-1">
          <div className="font-extrabold text-amber-300">
            💻 Windows PC ブリッジ起動コマンド
          </div>
          <code className="block bg-stone-800 rounded-lg px-2.5 py-1.5 text-[10px] text-emerald-300 select-all">
            python bridge/ble_midi_bridge.py
          </code>
          <p className="text-[10px] text-stone-400">
            MACアドレスを自動キャッシュして高速再接続し、Ctrl+C終了時に自動切断します。
          </p>
        </div>
      </div>
    </div>
  );
};
