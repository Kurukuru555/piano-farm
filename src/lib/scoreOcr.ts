import { GoogleGenAI } from '@google/genai';
import { SavedScore, ScoreHand, ScoreNote } from '../types/game';

const GEMINI_KEY_STORAGE = 'piano-farm-gemini-api-key-v1';

export function loadGeminiApiKey(): string {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function saveGeminiApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
  } catch {
    // ignore
  }
}

/**
 * Resizes, optionally rotates (0/90/180/270 deg), and compresses a sheet-music photo to crisp JPEG base64.
 */
async function fileToOptimizedBase64(
  file: File,
  rotationDeg = 0
): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const rot = ((rotationDeg % 360) + 360) % 360;
        const swapDims = rot === 90 || rot === 270;
        const maxDim = 2048;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = swapDims ? height : width;
        canvas.height = swapDims ? width : height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas context unavailable');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rot * Math.PI) / 180);
        ctx.drawImage(img, -width / 2, -height / 2, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ base64, mimeType: 'image/jpeg' });
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('画像の読み込みに失敗しました'));
    };
    img.src = url;
  });
}

type CompactNoteTuple = [number, number, number, number, string?, number?];

interface VerboseNoteObj {
  measure: number;
  beatInMeasure: number;
  midi: number;
  durationBeats: number;
  hand?: string;
  velocity?: number;
}

interface GeminiPageResponse {
  title?: string;
  bpm?: number;
  timeSignature?: string;
  beatsPerMeasure?: number;
  keySignature?: string;
  measureCount?: number;
  notes?: Array<CompactNoteTuple | VerboseNoteObj>;
}

function extractJsonObject(raw: string): GeminiPageResponse {
  const trimmed = raw.trim();
  // Strip optional markdown code fences
  const cleaned = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(cleaned) as GeminiPageResponse;
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      return JSON.parse(match[0]) as GeminiPageResponse;
    }
    throw new Error('JSONの抽出に失敗しました');
  }
}

function formatGeminiError(err: unknown): string {
  if (err && typeof err === 'object') {
    const anyErr = err as { body?: string; message?: string; statusCode?: number };
    if (typeof anyErr.body === 'string' && anyErr.body.trim()) {
      try {
        const parsed = JSON.parse(anyErr.body) as { error?: { message?: string; status?: string } };
        if (parsed.error?.message) {
          return `Gemini API エラー (${anyErr.statusCode || ''}): ${parsed.error.message}`;
        }
      } catch {
        return `Gemini API エラー: ${anyErr.body.slice(0, 200)}`;
      }
    }
    if (anyErr.message) return anyErr.message;
  }
  return '楽譜の解析に失敗しました';
}

/**
 * Parses 1 or more sheet-music page photos sequentially using Gemini 4 Hydrogen,
 * carrying over key/time signature and tempo across pages and stitching them into one SavedScore.
 */
export async function ocrScorePagesWithGemini(params: {
  apiKey: string;
  files: File[];
  rotations?: number[];
  customTitle?: string;
  appendTo?: SavedScore;
  onProgress?: (pageNumber: number, totalPages: number, status: string) => void;
}): Promise<SavedScore> {
  const { apiKey, files, rotations, customTitle, appendTo, onProgress } = params;
  if (!apiKey.trim()) {
    throw new Error('Gemini APIキーを設定欄に入力してください。');
  }
  if (files.length === 0) {
    throw new Error('楽譜の画像を選択してください。');
  }

  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });

  let title = customTitle?.trim() || appendTo?.title || '';
  let bpm = appendTo?.bpm || 96;
  let timeSignature = appendTo?.timeSignature || '4/4';
  let beatsPerMeasure = appendTo?.beatsPerMeasure || 4;
  let keySignature = appendTo?.keySignature || 'C major';
  let runningMeasureOffset = appendTo?.totalMeasures || 0;
  let runningPageOffset = appendTo?.totalPages || 0;

  const allNotes: ScoreNote[] = appendTo ? [...appendTo.notes] : [];

  for (let idx = 0; idx < files.length; idx++) {
    const pageNum = runningPageOffset + idx + 1;
    onProgress?.(
      idx + 1,
      files.length,
      `ページ ${idx + 1}/${files.length} を解析中…（音符を読み取っています）`
    );

    const { base64, mimeType } = await fileToOptimizedBase64(
      files[idx],
      rotations?.[idx] || 0
    );

    const continuityContext =
      pageNum > 1
        ? `This is page ${pageNum} continuing from the previous page. Previous page context: Key=${keySignature}, TimeSignature=${timeSignature} (${beatsPerMeasure} quarter-note beats/measure), Tempo=${bpm} BPM. Inherit these unless explicitly changed on this page.`
        : `This is page 1 of a piano sheet music score. Read the title, key signature, time signature, tempo (default 96 BPM if unmarked), and all measures carefully.`;

    const basePrompt = [
      'You are an expert Optical Music Recognition (OMR) pianist and score transcriber.',
      'ORIENTATION: The photo may be rotated 90, 180, or 270 degrees (sideways or upside-down). First identify the true upright orientation using the treble/bass clefs and title text so staff lines run horizontally left-to-right, then read the music in that upright orientation.',
      continuityContext,
      'IMPORTANT: Read EVERY staff system on this sheet music image from top to bottom, and EVERY measure from left to right.',
      'Transcribe ALL playable notes in ALL measures for BOTH Right Hand ("R", treble staff) and Left Hand ("L", bass staff). A full piano page usually contains 80 to 500+ notes — NEVER stop after 1 measure or output a sample!',
      'Apply the key signature sharps/flats and accidentals accurately. Middle C (C4) = MIDI 60.',
      'For simultaneous chord notes, use the exact same measure and beatInMeasure.',
      'Number measures on this page sequentially starting at 1.',
      'Use COMPACT array tuples for each note: [measure, beatInMeasure, midi, durationBeats, "R"|"L", velocity]',
      'Return ONLY raw JSON (no markdown, no comments):',
      '{"title":"Piece Title","bpm":120,"timeSignature":"4/4","beatsPerMeasure":4,"keySignature":"A minor","measureCount":16,"notes":[[1,0,64,0.5,"R",75],[1,0,45,2,"L",70],[1,0.5,69,0.5,"R",78],[1,1,72,0.5,"R",80],[2,0,71,1,"R",82],[2,0,52,2,"L",72]]}',
    ].join('\n');

    const callModel = async (promptText: string): Promise<GeminiPageResponse> => {
      const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
      let rawText = '';
      let lastErr: unknown = null;

      for (const modelName of modelsToTry) {
        try {
          const response = await ai.interactions.create({
            model: modelName,
            input: [
              { type: 'text', text: promptText },
              { type: 'image', data: base64, mime_type: mimeType },
            ],
            response_format: {
              type: 'text',
              mime_type: 'application/json',
            },
            generation_config: {
              max_output_tokens: 16384,
              temperature: 0.1,
            },
          });
          rawText = response.output_text || '';
          if (rawText.trim()) break;
        } catch (err) {
          lastErr = err;
        }
      }

      if (!rawText.trim()) {
        throw new Error(formatGeminiError(lastErr));
      }

      try {
        return extractJsonObject(rawText);
      } catch {
        throw new Error(
          `ページ ${idx + 1} の解析結果をJSONとして読み取れませんでした。もう一度お試しください。`
        );
      }
    };

    let parsed = await callModel(basePrompt);
    // If the model returned fewer than 5 notes, retry once with an explicit reminder
    if (!parsed.notes || parsed.notes.length < 5) {
      onProgress?.(
        idx + 1,
        files.length,
        `ページ ${idx + 1}/${files.length} の音符を再精査中…`
      );
      parsed = await callModel(
        basePrompt +
          '\nCRITICAL: Your previous attempt missed almost all notes. Carefully scan EVERY measure on EVERY line of the sheet music and output ALL right-hand and left-hand notes!'
      );
    }

    if (pageNum === 1) {
      if (!title && parsed.title) title = parsed.title.trim();
      if (parsed.bpm && parsed.bpm >= 35 && parsed.bpm <= 220) bpm = Math.round(parsed.bpm);
      if (parsed.timeSignature) timeSignature = parsed.timeSignature;
      if (parsed.beatsPerMeasure && parsed.beatsPerMeasure > 0) {
        beatsPerMeasure = parsed.beatsPerMeasure;
      }
      if (parsed.keySignature) keySignature = parsed.keySignature;
    } else {
      if (parsed.keySignature) keySignature = parsed.keySignature;
    }

    const pageNotes = Array.isArray(parsed.notes) ? parsed.notes : [];
    let maxMeasureOnPage = Math.max(1, Math.round(parsed.measureCount || 1));

    for (const rawNote of pageNotes) {
      let localMeasureRaw: number;
      let beatRaw: number;
      let midiRaw: number;
      let durRaw: number;
      let handRaw: string | undefined;
      let velRaw: number | undefined;

      if (Array.isArray(rawNote)) {
        localMeasureRaw = Number(rawNote[0]);
        beatRaw = Number(rawNote[1]);
        midiRaw = Number(rawNote[2]);
        durRaw = Number(rawNote[3]);
        handRaw = rawNote[4];
        velRaw = rawNote[5];
      } else {
        localMeasureRaw = Number(rawNote.measure);
        beatRaw = Number(rawNote.beatInMeasure);
        midiRaw = Number(rawNote.midi);
        durRaw = Number(rawNote.durationBeats);
        handRaw = rawNote.hand;
        velRaw = rawNote.velocity;
      }

      if (!Number.isFinite(midiRaw)) continue;

      const localMeasure = Math.max(1, Math.round(localMeasureRaw || 1));
      if (localMeasure > maxMeasureOnPage) maxMeasureOnPage = localMeasure;
      const globalMeasure = runningMeasureOffset + localMeasure;
      const beatInMeasure = Math.max(0, Number.isFinite(beatRaw) ? beatRaw : 0);
      const startBeat = (globalMeasure - 1) * beatsPerMeasure + beatInMeasure;
      const midi = Math.max(21, Math.min(108, Math.round(midiRaw)));
      const durationBeats = Math.max(0.125, Math.min(16, Number.isFinite(durRaw) ? durRaw : 1));
      const hStr = String(handRaw || 'R').toLowerCase();
      const hand: ScoreHand = hStr === 'l' || hStr === 'left' ? 'left' : 'right';
      const velocity = Math.max(30, Math.min(120, Math.round(velRaw || 78)));

      allNotes.push({
        midi,
        startBeat,
        durationBeats,
        velocity,
        hand,
        measure: globalMeasure,
        page: pageNum,
      });
    }

    runningMeasureOffset += maxMeasureOnPage;
  }

  if (allNotes.length === 0) {
    throw new Error('楽譜から音符を検出できませんでした。明るい場所でピントを合わせて撮り直してみてください。');
  }

  allNotes.sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);

  return {
    id: appendTo?.id || `score-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: title || `写真楽譜 (${new Date().toLocaleDateString('ja-JP')})`,
    source: 'ocr',
    bpm,
    timeSignature,
    beatsPerMeasure,
    keySignature,
    totalMeasures: runningMeasureOffset,
    totalPages: runningPageOffset + files.length,
    createdAt: appendTo?.createdAt || Date.now(),
    notes: allNotes,
  };
}
