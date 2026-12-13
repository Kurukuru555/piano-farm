import React, { useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileMusic,
  KeyRound,
  Loader2,
  Music2,
  Play,
  Plus,
  Repeat,
  RotateCw,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { downloadScoreAsMidi } from '../lib/abcParser';
import { loadGeminiApiKey, ocrScorePagesWithGemini, saveGeminiApiKey } from '../lib/scoreOcr';
import { parseMidiFile, parseMusicXmlFile } from '../lib/scoreImport';
import { HandFilter, OutputTarget } from '../lib/scorePlayer';
import { playSfx } from '../lib/sfx';
import { SavedScore } from '../types/game';

interface ScorePanelProps {
  scores: SavedScore[];
  bleConnected: boolean;
  playingScoreId: string | null;
  scorePlayProgress: { ratio: number; currentMeasure: number };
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
}

export const ScorePanel: React.FC<ScorePanelProps> = ({
  scores,
  bleConnected,
  playingScoreId,
  scorePlayProgress,
  onAddOrUpdateScore,
  onDeleteScore,
  onPlayScore,
  onStopScore,
}) => {
  const [apiKey, setApiKey] = useState<string>(() => loadGeminiApiKey());
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [queuedPages, setQueuedPages] = useState<
    Array<{ file: File; previewUrl: string; rotation: number }>
  >([]);
  const [customTitle, setCustomTitle] = useState('');
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrStatus, setOcrStatus] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [appendTarget, setAppendTarget] = useState<SavedScore | null>(null);

  // Playback controls state
  const [selectedScoreId, setSelectedScoreId] = useState<string | null>(
    scores[0]?.id ?? null
  );
  const [speedRatio, setSpeedRatio] = useState(1.0);
  const [handFilter, setHandFilter] = useState<HandFilter>('both');
  const [loop, setLoop] = useState(false);
  const [preferPiano, setPreferPiano] = useState(true);
  const [startMeasure, setStartMeasure] = useState(1);
  const [endMeasure, setEndMeasure] = useState(scores[0]?.totalMeasures || 8);
  const [showAbc, setShowAbc] = useState(false);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeScore =
    scores.find((s) => s.id === selectedScoreId) || scores[0] || null;

  const selectScore = (s: SavedScore) => {
    playSfx('tap');
    setSelectedScoreId(s.id);
    setStartMeasure(1);
    setEndMeasure(s.totalMeasures);
  };

  const handleSaveKey = (val: string) => {
    setApiKey(val);
    saveGeminiApiKey(val);
  };

  const handleAddPhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    if (picked.length > 0) {
      const items = picked.map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file),
        rotation: 0,
      }));
      setQueuedPages((prev) => [...prev, ...items].slice(0, 8));
      setErrorMsg(null);
    }
    e.target.value = '';
  };

  const handleRotatePage = (idx: number) => {
    playSfx('tap');
    setQueuedPages((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, rotation: (p.rotation + 90) % 360 } : p))
    );
  };

  const handleRemovePage = (idx: number) => {
    setQueuedPages((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleRunOcr = async () => {
    setErrorMsg(null);
    if (!apiKey.trim()) {
      setShowKeyBox(true);
      setErrorMsg('先に親御さんの Gemini API キーを設定欄に入力してください。');
      return;
    }
    if (queuedPages.length === 0) {
      setErrorMsg('楽譜の写真を1枚以上追加してください。');
      return;
    }

    setOcrBusy(true);
    try {
      const result = await ocrScorePagesWithGemini({
        apiKey,
        files: queuedPages.map((p) => p.file),
        rotations: queuedPages.map((p) => p.rotation),
        customTitle: appendTarget ? undefined : customTitle,
        appendTo: appendTarget || undefined,
        onProgress: (_p, _t, msg) => setOcrStatus(msg),
      });
      onAddOrUpdateScore(result);
      setSelectedScoreId(result.id);
      setStartMeasure(1);
      setEndMeasure(result.totalMeasures);
      queuedPages.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      setQueuedPages([]);
      setCustomTitle('');
      setAppendTarget(null);
      setOcrStatus(null);
      playSfx('levelUp');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '楽譜の解析に失敗しました');
      playSfx('error');
    } finally {
      setOcrBusy(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    try {
      let score: SavedScore;
      if (/\.(mid|midi)$/i.test(file.name)) {
        const buf = await file.arrayBuffer();
        score = parseMidiFile(buf, file.name);
      } else {
        const text = await file.text();
        score = parseMusicXmlFile(text, file.name);
      }
      onAddOrUpdateScore(score);
      setSelectedScoreId(score.id);
      setStartMeasure(1);
      setEndMeasure(score.totalMeasures);
      playSfx('harvest');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ファイルの読み込みに失敗しました');
      playSfx('error');
    }
  };

  const handlePlayToggle = () => {
    if (!activeScore) return;
    if (playingScoreId === activeScore.id) {
      onStopScore();
      return;
    }
    const outputTarget: OutputTarget = bleConnected && preferPiano ? 'piano' : 'speaker';
    onPlayScore(activeScore, {
      speedRatio,
      handFilter,
      startMeasure: Math.max(1, Math.min(activeScore.totalMeasures, startMeasure)),
      endMeasure: Math.max(startMeasure, Math.min(activeScore.totalMeasures, endMeasure)),
      loop,
      outputTarget,
    });
  };

  const selectPageRange = (pageNum: number) => {
    if (!activeScore) return;
    const pageNotes = activeScore.notes.filter((n) => n.page === pageNum);
    if (pageNotes.length === 0) return;
    const minM = Math.min(...pageNotes.map((n) => n.measure));
    const maxM = Math.max(...pageNotes.map((n) => n.measure));
    setStartMeasure(minM);
    setEndMeasure(maxM);
    playSfx('tap');
  };

  return (
    <div className="rounded-2xl bg-white/92 border border-amber-200 p-3.5 shadow-xs space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-extrabold text-stone-800">
          <Music2 className="w-4 h-4 text-indigo-600" />
          楽譜OCR＆ピアノお手本再生
        </div>
        <button
          type="button"
          onClick={() => setShowKeyBox((s) => !s)}
          className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-extrabold ${
            apiKey
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-amber-100 text-amber-900'
          }`}
        >
          <KeyRound className="w-3 h-3" />
          {apiKey ? 'APIキー設定済' : 'APIキー設定'}
          {showKeyBox ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      </div>

      {/* Collapsible Gemini API Key Settings */}
      {showKeyBox && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 space-y-1.5 text-[11px]">
          <div className="font-extrabold text-stone-700">
            親御さんの Gemini API キー（この端末のみに保存）
          </div>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => handleSaveKey(e.target.value)}
            placeholder="AIza..."
            className="w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-mono"
          />
          <p className="text-[10px] text-stone-500 leading-snug">
            Google AI Studio の無料枠キーを入力すると、お子さんのスマホでも写真OCRが使えます。
          </p>
        </div>
      )}

      {/* Import Actions: Photo OCR (Multi-page) + MIDI/MusicXML */}
      <div className="rounded-2xl bg-indigo-50/75 border border-indigo-200 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-indigo-950">
            {appendTarget
              ? `📄 「${appendTarget.title}」にページを追加`
              : '楽譜を取り込む'}
          </span>
          {appendTarget && (
            <button
              type="button"
              onClick={() => setAppendTarget(null)}
              className="text-[10px] font-bold text-rose-600 underline"
            >
              キャンセル
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={ocrBusy}
            onClick={() => photoInputRef.current?.click()}
            className="py-2 px-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs active:scale-95"
          >
            <Camera className="w-3.5 h-3.5" />
            写真を追加（複数可）
          </button>

          <button
            type="button"
            disabled={ocrBusy}
            onClick={() => fileInputRef.current?.click()}
            className="py-2 px-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs active:scale-95"
          >
            <Upload className="w-3.5 h-3.5" />
            .mid / .xml 読込
          </button>
        </div>

        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleAddPhotos}
          className="hidden"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept=".mid,.midi,.xml,.musicxml"
          onChange={handleImportFile}
          className="hidden"
        />

        {/* Queued Pages Preview with 90° Rotate Button */}
        {queuedPages.length > 0 && (
          <div className="pt-1 space-y-2">
            {!appendTarget && (
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="曲名（空欄なら楽譜から自動読み取り）"
                className="w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-bold"
              />
            )}
            <div className="space-y-1.5">
              {queuedPages.map((p, idx) => (
                <div
                  key={`${p.file.name}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white p-1.5 text-[11px] border border-indigo-100"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-11 h-11 rounded-lg bg-stone-100 overflow-hidden flex items-center justify-center shrink-0 border border-stone-200">
                      <img
                        src={p.previewUrl}
                        alt={`P.${idx + 1}`}
                        className="w-full h-full object-contain transition-transform duration-200"
                        style={{ transform: `rotate(${p.rotation}deg)` }}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-extrabold text-stone-800 truncate">
                        P.{idx + 1}: {p.file.name}
                      </div>
                      <div className="text-[10px] text-stone-500">
                        回転: {p.rotation}°（横向き・逆さOK）
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      title="90°回転"
                      onClick={() => handleRotatePage(idx)}
                      className="px-2 py-1 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-800 font-extrabold flex items-center gap-0.5 active:scale-95"
                    >
                      <RotateCw className="w-3 h-3" />
                      回転
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemovePage(idx)}
                      className="text-rose-500 hover:text-rose-700 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              disabled={ocrBusy}
              onClick={handleRunOcr}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:opacity-60 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm active:scale-95"
            >
              {ocrBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {ocrStatus || '解析中…'}
                </>
              ) : (
                <>
                  <FileMusic className="w-4 h-4" />
                  {queuedPages.length}ページをAI解析して保存
                </>
              )}
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl bg-rose-100 border border-rose-300 px-2.5 py-1.5 text-[11px] font-bold text-rose-800">
            ⚠️ {errorMsg}
          </div>
        )}
      </div>

      {/* Saved Scores List & Player */}
      {scores.length === 0 ? (
        <div className="py-4 text-center text-stone-500 text-xs">
          まだ楽譜がありません。写真OCRまたは `.mid` / `.xml` から追加すると PX-S1100 でお手本再生できます！
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* Score Selector Pills */}
          <div className="flex flex-wrap gap-1.5">
            {scores.map((s) => {
              const selected = activeScore?.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => selectScore(s)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold border transition-all ${
                    selected
                      ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs'
                      : 'bg-amber-50 text-stone-700 border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  🎼 {s.title}
                </button>
              );
            })}
          </div>

          {/* Active Score Player Controls */}
          {activeScore && (
            <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-3 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-black text-stone-800">{activeScore.title}</div>
                  <div className="text-[10px] font-bold text-stone-500">
                    BPM {activeScore.bpm} ・ {activeScore.timeSignature} ・ {activeScore.keySignature} ・{' '}
                    {activeScore.totalMeasures}小節 ・ {activeScore.totalPages}P ・ {activeScore.notes.length}音
                  </div>
                  {activeScore.validationSummary && (
                    <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                      <CheckCircle2 className="w-3 h-3" />
                      {activeScore.validationSummary}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    title="MIDIファイル(.mid)を保存"
                    onClick={() => downloadScoreAsMidi(activeScore)}
                    className="p-1.5 rounded-lg bg-white border border-amber-200 text-sky-600 hover:bg-sky-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  {activeScore.source === 'ocr' && (
                    <button
                      type="button"
                      title="次のページを写真OCRで追加"
                      onClick={() => {
                        setAppendTarget(activeScore);
                        photoInputRef.current?.click();
                      }}
                      className="px-2 py-1 rounded-lg bg-indigo-100 text-indigo-800 text-[10px] font-extrabold flex items-center gap-0.5"
                    >
                      <Plus className="w-3 h-3" />P追加
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteScore(activeScore.id)}
                    className="p-1.5 rounded-lg bg-white border border-amber-200 text-rose-500 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Output Target (PX-S1100 vs Speaker) */}
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-stone-600">再生先:</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={!bleConnected}
                    onClick={() => setPreferPiano(true)}
                    className={`px-2.5 py-1 rounded-lg font-extrabold ${
                      bleConnected && preferPiano
                        ? 'bg-emerald-500 text-white'
                        : bleConnected
                          ? 'bg-white border border-amber-200 text-stone-600'
                          : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    🎹 PX-S1100本体
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferPiano(false)}
                    className={`px-2.5 py-1 rounded-lg font-extrabold ${
                      !bleConnected || !preferPiano
                        ? 'bg-sky-500 text-white'
                        : 'bg-white border border-amber-200 text-stone-600'
                    }`}
                  >
                    📱 スマホ音
                  </button>
                </div>
              </div>

              {/* Hand Filter & Tempo Speed */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex gap-1">
                  {(
                    [
                      { id: 'both', label: '両手' },
                      { id: 'right', label: '右手' },
                      { id: 'left', label: '左手' },
                    ] as const
                  ).map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setHandFilter(h.id)}
                      className={`px-2 py-1 rounded-lg font-extrabold ${
                        handFilter === h.id
                          ? 'bg-indigo-500 text-white'
                          : 'bg-white border border-amber-200 text-stone-700'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>

                <div className="flex gap-1">
                  {[0.5, 0.75, 1.0, 1.2].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSpeedRatio(sp)}
                      className={`px-2 py-1 rounded-lg font-extrabold tabular-nums ${
                        speedRatio === sp
                          ? 'bg-amber-400 text-amber-950'
                          : 'bg-white border border-amber-200 text-stone-700'
                      }`}
                    >
                      {Math.round(sp * 100)}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Page Quick Buttons & Measure A-B Repeat */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1">
                  <span className="font-bold text-stone-600">小節:</span>
                  <input
                    type="number"
                    min={1}
                    max={activeScore.totalMeasures}
                    value={startMeasure}
                    onChange={(e) => setStartMeasure(Math.max(1, Number(e.target.value)))}
                    className="w-12 rounded-lg border border-amber-300 bg-white px-1.5 py-0.5 text-center font-bold"
                  />
                  <span>〜</span>
                  <input
                    type="number"
                    min={startMeasure}
                    max={activeScore.totalMeasures}
                    value={endMeasure}
                    onChange={(e) =>
                      setEndMeasure(
                        Math.max(startMeasure, Math.min(activeScore.totalMeasures, Number(e.target.value)))
                      )
                    }
                    className="w-12 rounded-lg border border-amber-300 bg-white px-1.5 py-0.5 text-center font-bold"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setLoop((l) => !l)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-extrabold ${
                    loop
                      ? 'bg-emerald-500 text-white'
                      : 'bg-white border border-amber-200 text-stone-600'
                  }`}
                >
                  <Repeat className="w-3 h-3" />
                  リピート {loop ? 'ON' : 'OFF'}
                </button>
              </div>

              {activeScore.totalPages > 1 && (
                <div className="flex flex-wrap gap-1 text-[10px]">
                  <span className="font-bold text-stone-500 py-0.5">ページ指定:</span>
                  {Array.from({ length: activeScore.totalPages }).map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => selectPageRange(i + 1)}
                      className="px-2 py-0.5 rounded-md bg-white border border-amber-200 font-bold text-stone-700 hover:bg-amber-100"
                    >
                      P.{i + 1}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setStartMeasure(1);
                      setEndMeasure(activeScore.totalMeasures);
                    }}
                    className="px-2 py-0.5 rounded-md bg-white border border-amber-200 font-bold text-indigo-700 hover:bg-indigo-50"
                  >
                    全ページ
                  </button>
                </div>
              )}

              {/* Play / Stop Button & Progress */}
              <button
                type="button"
                onClick={handlePlayToggle}
                className={`w-full py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-sm active:scale-95 ${
                  playingScoreId === activeScore.id
                    ? 'bg-rose-500 hover:bg-rose-600 text-white'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white'
                }`}
              >
                {playingScoreId === activeScore.id ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    お手本再生を停止（現在 {scorePlayProgress.currentMeasure}小節目）
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    {bleConnected && preferPiano
                      ? '🎹 PX-S1100 本体の音でお手本再生！'
                      : '📱 スマホの音でお手本再生'}
                  </>
                )}
              </button>

              {playingScoreId === activeScore.id && (
                <div className="h-1.5 rounded-full bg-emerald-200 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-100"
                    style={{ width: `${Math.round(scorePlayProgress.ratio * 100)}%` }}
                  />
                </div>
              )}

              {activeScore.abcText && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAbc((s) => !s)}
                    className="text-[10px] font-bold text-indigo-700 underline"
                  >
                    {showAbc ? 'ABC記譜法を閉じる' : '中間データ（ABC記譜法）を確認する'}
                  </button>
                  {showAbc && (
                    <pre className="mt-1.5 max-h-36 overflow-auto rounded-xl bg-stone-900 text-emerald-300 p-2 text-[10px] font-mono whitespace-pre-wrap">
                      {activeScore.abcText}
                    </pre>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
