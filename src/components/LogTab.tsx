import React, { useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Check,
  Download,
  Mic,
  Pencil,
  Play,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import { CROPS, QUALITY_LIST, QUALITY_MAP } from '../data/catalog';
import { MASCOT_STAGES, MascotProgressInfo } from '../lib/mascot';
import {
  downloadRecordingAsMidi,
  PLAYBACK_TONES,
  PlaybackToneId,
} from '../lib/midiRecorder';
import { HandFilter, OutputTarget } from '../lib/scorePlayer';
import {
  DailyPracticeLog,
  EncyclopediaEntry,
  ExpressivenessBreakdown,
  CropId,
  MetronomeSessionResult,
  PracticeRecording,
  SavedScore,
} from '../types/game';
import { CropArt } from './CropArt';
import { MascotArt } from './MascotArt';
import { PracticeCalendar } from './PracticeCalendar';
import { ScorePanel } from './ScorePanel';

interface LogTabProps {
  todayLog: DailyPracticeLog;
  todayKey: string;
  dailyLogs: Record<string, DailyPracticeLog>;
  totalKeystrokes: number;
  streakDays: number;
  expressiveness: ExpressivenessBreakdown;
  encyclopedia: Record<CropId, EncyclopediaEntry>;
  mascotProgress: MascotProgressInfo;
  recordings: PracticeRecording[];
  rhythmHistory: MetronomeSessionResult[];
  playingRecordingId: string | null;
  playbackProgress: number;
  playbackTone: PlaybackToneId;
  recordingOutputTarget: OutputTarget;
  bleConnected: boolean;
  scores: SavedScore[];
  playingScoreId: string | null;
  scorePlayProgress: { ratio: number; currentMeasure: number };
  onChangePlaybackTone: (tone: PlaybackToneId) => void;
  onChangeRecordingOutputTarget: (target: OutputTarget) => void;
  onPlayRecording: (id: string) => void;
  onDeleteRecording: (id: string) => void;
  onRenameRecording: (id: string, title: string) => void;
  onAddOrUpdateScore: (score: SavedScore) => void;
  onDeleteScore: (id: string) => void;
  onPlayScore: (
    score: SavedScore,
    opts: {
      speedRatio: number;
      handFilter: HandFilter;
      startMeasure: number;
      endMeasure: number;
      loop: boolean;
      outputTarget: OutputTarget;
    }
  ) => void;
  onStopScore: () => void;
  onResetData: () => void;
}

function formatDuration(ms: number): string {
  const sec = Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const LogTab: React.FC<LogTabProps> = ({
  todayLog,
  todayKey,
  dailyLogs,
  totalKeystrokes,
  streakDays,
  expressiveness,
  encyclopedia,
  mascotProgress,
  recordings,
  rhythmHistory,
  playingRecordingId,
  playbackProgress,
  playbackTone,
  recordingOutputTarget,
  bleConnected,
  scores,
  playingScoreId,
  scorePlayProgress,
  onChangePlaybackTone,
  onChangeRecordingOutputTarget,
  onPlayRecording,
  onDeleteRecording,
  onRenameRecording,
  onAddOrUpdateScore,
  onDeleteScore,
  onPlayScore,
  onStopScore,
  onResetData,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  const startRename = (rec: PracticeRecording) => {
    setEditingId(rec.id);
    setDraftTitle(rec.title);
  };

  const commitRename = (id: string) => {
    onRenameRecording(id, draftTitle);
    setEditingId(null);
  };
  const discoveredCount = CROPS.filter(
    (c) => (encyclopedia[c.id]?.harvestCount || 0) > 0
  ).length;

  const metrics = [
    {
      label: '強弱の幅（Velocity差）',
      score: expressiveness.dynamics,
      max: 40,
      color: 'bg-rose-500',
    },
    {
      label: '両手バランス（中央ド基準）',
      score: expressiveness.handBalance,
      max: 25,
      color: 'bg-amber-500',
    },
    {
      label: '和音・レガート感',
      score: expressiveness.chordLegato,
      max: 20,
      color: 'bg-emerald-500',
    },
    {
      label: 'ペダル活用（CC#64）',
      score: expressiveness.pedal,
      max: 15,
      color: 'bg-sky-500',
    },
  ];

  const handleReset = () => {
    if (window.confirm('すべての農園データと練習ログを初期化しますか？この操作は取り消せません。')) {
      onResetData();
    }
  };

  return (
    <div className="space-y-3">
      {/* Today's Practice Summary */}
      <div className="rounded-2xl bg-white/90 border border-amber-200 p-3.5 shadow-xs">
        <div className="flex items-center gap-2 text-sm font-extrabold text-stone-800">
          <BarChart3 className="w-4 h-4 text-emerald-600" />
          今日の練習記録
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 text-center">
            <div className="text-[10px] font-bold text-emerald-800">今日の打鍵</div>
            <div className="text-lg font-black text-emerald-950 tabular-nums mt-0.5">
              {todayLog.keystrokes.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-center">
            <div className="text-[10px] font-bold text-amber-800">獲得成長pt</div>
            <div className="text-lg font-black text-amber-950 tabular-nums mt-0.5">
              {Math.floor(todayLog.pointsEarned).toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl bg-sky-50 border border-sky-200 p-2.5 text-center">
            <div className="text-[10px] font-bold text-sky-800">累計打鍵</div>
            <div className="text-lg font-black text-sky-950 tabular-nums mt-0.5">
              {totalKeystrokes.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="mt-2 text-[11px] text-stone-500 flex justify-between px-1">
          <span>本日の最高表現力: {todayLog.bestExpressiveness}点</span>
          <span>連続練習: {streakDays}日</span>
        </div>
      </div>

      {/* Monthly Practice Stamp Calendar & 7-day Chart */}
      <PracticeCalendar
        dailyLogs={dailyLogs}
        todayKey={todayKey}
        streakDays={streakDays}
      />

      {/* Sheet Music OCR & PX-S1100 Demo Playback */}
      <ScorePanel
        scores={scores}
        bleConnected={bleConnected}
        playingScoreId={playingScoreId}
        scorePlayProgress={scorePlayProgress}
        onAddOrUpdateScore={onAddOrUpdateScore}
        onDeleteScore={onDeleteScore}
        onPlayScore={onPlayScore}
        onStopScore={onStopScore}
      />

      {/* MIDI Performance Recordings Library */}
      <div className="rounded-2xl bg-white/90 border border-amber-200 p-3.5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-extrabold text-stone-800">
            <Mic className="w-4 h-4 text-rose-500" />
            演奏録音ライブラリ
          </div>
          <span className="text-xs font-bold text-stone-500">{recordings.length} / 30件</span>
        </div>

        {/* Recording Output Target (PX-S1100 vs Phone Speaker) */}
        {bleConnected && (
          <div className="mt-2 flex items-center gap-1.5 text-[11px]">
            <span className="font-bold text-stone-500">出力先:</span>
            <button
              type="button"
              onClick={() => onChangeRecordingOutputTarget('piano')}
              className={`px-2.5 py-0.5 rounded-full font-extrabold ${
                recordingOutputTarget === 'piano'
                  ? 'bg-emerald-500 text-white'
                  : 'bg-amber-100 text-stone-700'
              }`}
            >
              🎹 PX-S1100本体
            </button>
            <button
              type="button"
              onClick={() => onChangeRecordingOutputTarget('speaker')}
              className={`px-2.5 py-0.5 rounded-full font-extrabold ${
                recordingOutputTarget === 'speaker'
                  ? 'bg-sky-500 text-white'
                  : 'bg-amber-100 text-stone-700'
              }`}
            >
              📱 スマホ音色
            </button>
          </div>
        )}

        {/* Tone Selector for Playback */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-stone-500 mr-0.5">再生音色:</span>
          {PLAYBACK_TONES.map((t) => {
            const active = playbackTone === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangePlaybackTone(t.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition-all active:scale-95 ${
                  active
                    ? 'bg-emerald-500 text-white shadow-2xs'
                    : 'bg-amber-100/80 text-stone-700 hover:bg-amber-200/80'
                }`}
              >
                {t.emoji} {t.label}
              </button>
            );
          })}
        </div>

        {recordings.length === 0 ? (
          <div className="py-6 text-center text-stone-500 text-xs space-y-1">
            <div className="text-xl">🎙️</div>
            <div className="font-bold">まだ録音がありません</div>
            <div>「畑」タブの「演奏を録音」ボタンからいつでも録音できます！</div>
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {recordings.map((rec) => {
              const isPlaying = playingRecordingId === rec.id;
              const qInfo = QUALITY_MAP[rec.qualityRank];

              return (
                <div
                  key={rec.id}
                  className={`rounded-2xl border p-2.5 transition-colors ${
                    isPlaying
                      ? 'bg-rose-50/90 border-rose-300'
                      : 'bg-amber-50/60 border-amber-200/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onPlayRecording(rec.id)}
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-xs active:scale-95 ${
                          isPlaying
                            ? 'bg-rose-500 text-white'
                            : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                        }`}
                        aria-label={isPlaying ? '停止' : '再生'}
                      >
                        {isPlaying ? (
                          <Square className="w-3.5 h-3.5 fill-current" />
                        ) : (
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        {editingId === rec.id ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              value={draftTitle}
                              onChange={(e) => setDraftTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(rec.id);
                              }}
                              className="w-full rounded-lg border border-amber-300 bg-white px-2 py-0.5 text-xs font-bold text-stone-800"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => commitRename(rec.id)}
                              className="p-1 rounded-lg bg-emerald-500 text-white"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-stone-800 truncate">
                              {rec.title}
                            </span>
                            <span
                              className={`text-[10px] font-black px-1.5 py-0.5 rounded-full border shrink-0 ${qInfo.badgeClass}`}
                            >
                              {qInfo.label} {rec.expressivenessScore}点
                            </span>
                          </div>
                        )}
                        <div className="text-[10px] text-stone-500 mt-0.5 tabular-nums">
                          長さ {formatDuration(rec.durationMs)} ・ {rec.noteCount}音
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        title="タイトルを編集"
                        onClick={() => startRename(rec)}
                        className="p-1.5 rounded-lg bg-white border border-amber-200 text-stone-600 hover:bg-amber-100"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="MIDIファイル(.mid)を保存"
                        onClick={() => downloadRecordingAsMidi(rec)}
                        className="p-1.5 rounded-lg bg-white border border-amber-200 text-sky-600 hover:bg-sky-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="削除"
                        onClick={() => onDeleteRecording(rec.id)}
                        className="p-1.5 rounded-lg bg-white border border-amber-200 text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isPlaying && (
                    <div className="mt-2 h-1.5 rounded-full bg-rose-200 overflow-hidden">
                      <div
                        className="h-full bg-rose-500 transition-all duration-100"
                        style={{ width: `${Math.round(playbackProgress * 100)}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Expressiveness Breakdown Bars */}
      <div className="rounded-2xl bg-white/90 border border-amber-200 p-3.5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-extrabold text-stone-800">
            <Award className="w-4 h-4 text-amber-500" />
            表現力スコア内訳
          </div>
          <span
            className={`text-xs font-black px-2.5 py-0.5 rounded-full border ${
              QUALITY_MAP[expressiveness.rank].badgeClass
            }`}
          >
            {QUALITY_MAP[expressiveness.rank].label}・{expressiveness.total}点
          </span>
        </div>
        <p className="text-[11px] text-stone-500 mt-1">
          直近100打鍵（現在 {expressiveness.sampleCount} 打鍵集計中）からリアルタイム判定
        </p>

        <div className="mt-3 space-y-2.5">
          {metrics.map((m) => {
            const pct = Math.round((m.score / m.max) * 100);
            return (
              <div key={m.label}>
                <div className="flex justify-between text-xs font-bold text-stone-700 mb-1">
                  <span>{m.label}</span>
                  <span className="tabular-nums">
                    {m.score} / {m.max}点
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden border border-stone-200/80">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${m.color}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Quality Rank Legend */}
        <div className="mt-3 pt-2.5 border-t border-amber-100 grid grid-cols-4 gap-1.5 text-center">
          {QUALITY_LIST.map((q) => (
            <div
              key={q.rank}
              className={`rounded-xl border px-1 py-1 text-[10px] font-bold ${q.badgeClass}`}
            >
              <div className="font-black">{q.label}</div>
              <div>×{q.multiplier.toFixed(1)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Rhythm Metronome Score History */}
      {rhythmHistory.length > 0 && (
        <div className="rounded-2xl bg-white/90 border border-amber-200 p-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-extrabold text-stone-800">
              <Activity className="w-4 h-4 text-emerald-600" />
              メトロノーム採点履歴
            </div>
            <span className="text-xs font-bold text-stone-500">
              直近 {rhythmHistory.length}件
            </span>
          </div>

          <div className="mt-2.5 space-y-2">
            {rhythmHistory.slice(0, 8).map((item) => {
              const d = new Date(item.recordedAt);
              const label = `${d.getMonth() + 1}/${d.getDate()} ${d
                .getHours()
                .toString()
                .padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 px-3 py-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-emerald-500 text-white font-black text-sm flex items-center justify-center shrink-0">
                      {item.grade}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-stone-800 flex items-center gap-1.5">
                        <span>{item.score}点</span>
                        <span className="text-[10px] font-mono text-stone-500">
                          BPM {item.bpm} ({item.beatsPerMeasure === 6 ? '6/8' : `${item.beatsPerMeasure}/4`})
                        </span>
                      </div>
                      <div className="text-[10px] text-stone-600 truncate">
                        {item.tendencyLabel}
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-[10px] text-stone-500 shrink-0 tabular-nums">
                    <div>{label}</div>
                    <div>{item.totalHits}打鍵 / 最大{item.maxCombo}コンボ</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Pinomaru Evolution Album */}
      <div className="rounded-2xl bg-white/90 border border-amber-200 p-3.5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-extrabold text-stone-800">
            <Award className="w-4 h-4 text-amber-500" />
            ピノまる成長アルバム
          </div>
          <span className="text-xs font-bold text-amber-700">
            Lv.{mascotProgress.level} / 100（累計 {mascotProgress.totalExp.toLocaleString()} EXP）
          </span>
        </div>
        <p className="text-[11px] text-stone-500 mt-1">
          1日15分の練習で約1年で最強の Lv.100 に到達！全8段階の進化を目指そう
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {MASCOT_STAGES.map((st) => {
            const unlocked = mascotProgress.level >= st.minLevel;
            const isCurrent = mascotProgress.stage.stage === st.stage;
            return (
              <div
                key={st.stage}
                className={`rounded-2xl border p-2.5 flex flex-col items-center text-center ${
                  isCurrent
                    ? 'bg-gradient-to-b from-amber-50 to-emerald-50 border-amber-400 ring-2 ring-amber-300/60'
                    : unlocked
                      ? 'bg-amber-50/70 border-amber-200'
                      : 'bg-stone-100/80 border-stone-200 opacity-70'
                }`}
              >
                <div className={unlocked ? '' : 'brightness-0 opacity-25'}>
                  <MascotArt stage={st.stage} mood={isCurrent ? 'happy' : 'normal'} size={62} />
                </div>
                <div className="text-xs font-extrabold text-stone-800 mt-1">
                  {unlocked ? st.name : '？？？'}
                </div>
                <span
                  className={`mt-1 text-[10px] font-black px-2 py-0.5 rounded-full border ${
                    unlocked ? st.badgeColor : 'bg-stone-200 text-stone-500 border-stone-300'
                  }`}
                >
                  Lv.{st.minLevel}〜
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Vegetable Encyclopedia */}
      <div className="rounded-2xl bg-white/90 border border-amber-200 p-3.5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-extrabold text-stone-800">
            <BookOpen className="w-4 h-4 text-emerald-600" />
            野菜図鑑
          </div>
          <span className="text-xs font-bold text-emerald-700">
            {discoveredCount} / {CROPS.length} 収穫済み
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {CROPS.map((crop) => {
            const entry = encyclopedia[crop.id];
            const discovered = (entry?.harvestCount || 0) > 0;
            const bestQ = entry?.bestQuality ? QUALITY_MAP[entry.bestQuality] : null;

            return (
              <div
                key={crop.id}
                className={`rounded-2xl border p-2.5 flex flex-col items-center text-center ${
                  discovered
                    ? 'bg-amber-50/70 border-amber-200'
                    : 'bg-stone-100/80 border-stone-200 opacity-70'
                }`}
              >
                <div className={discovered ? '' : 'brightness-0 opacity-25'}>
                  <CropArt cropId={crop.id} progress={1} health="healthy" size={54} />
                </div>
                <div className="text-xs font-extrabold text-stone-800 mt-1">
                  {discovered ? crop.name : '？？？'}
                </div>
                {discovered ? (
                  <>
                    <div className="text-[10px] text-stone-500 mt-0.5">
                      収穫 {entry.harvestCount}回
                    </div>
                    {bestQ && (
                      <span
                        className={`mt-1 text-[10px] font-black px-2 py-0.5 rounded-full border ${bestQ.badgeClass}`}
                      >
                        最高: {bestQ.label}
                      </span>
                    )}
                  </>
                ) : (
                  <div className="text-[10px] text-stone-400 mt-0.5">未収穫</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Data Reset */}
      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={handleReset}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/80 border border-rose-200 text-rose-600 text-xs font-bold hover:bg-rose-50 active:scale-95"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          セーブデータをリセット
        </button>
      </div>
    </div>
  );
};
