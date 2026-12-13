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
 * Resizes and compresses a smartphone sheet-music photo to a crisp JPEG base64 string.
 */
async function fileToOptimizedBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas context unavailable');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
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

interface GeminiPageResponse {
  title?: string;
  bpm?: number;
  timeSignature?: string;
  beatsPerMeasure?: number;
  keySignature?: string;
  measureCount?: number;
  notes?: Array<{
    measure: number;
    beatInMeasure: number;
    midi: number;
    durationBeats: number;
    hand?: string;
    velocity?: number;
  }>;
}

const SCORE_PAGE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Title of the piece if visible on the page' },
    bpm: { type: 'number', description: 'Estimated tempo in BPM (e.g. 90, 100, 120)' },
    timeSignature: { type: 'string', description: 'Time signature such as 4/4, 3/4, 2/4, 6/8' },
    beatsPerMeasure: {
      type: 'number',
      description: 'Quarter-note beats per measure (4 for 4/4, 3 for 3/4, 2 for 2/4, 3 for 6/8)',
    },
    keySignature: { type: 'string', description: 'Key signature (e.g., C major, G major, F major)' },
    measureCount: { type: 'number', description: 'Total number of measures on this page' },
    notes: {
      type: 'array',
      description: 'All playable piano notes on this page in chronological order',
      items: {
        type: 'object',
        properties: {
          measure: { type: 'number', description: '1-based measure number on this page' },
          beatInMeasure: {
            type: 'number',
            description: '0-based beat offset within the measure (quarter note = 1.0, eighth = 0.5)',
          },
          midi: {
            type: 'number',
            description: 'MIDI note number (Middle C = 60, C5 = 72, C3 = 48, range 21-108), applying key signature and accidentals',
          },
          durationBeats: {
            type: 'number',
            description: 'Duration in quarter-note beats (quarter=1, half=2, whole=4, eighth=0.5, dotted quarter=1.5)',
          },
          hand: {
            type: 'string',
            enum: ['right', 'left'],
            description: 'Treble staff = right, Bass staff = left',
          },
          velocity: {
            type: 'number',
            description: 'Dynamics velocity 45-105 (p=55, mf=78, f=95)',
          },
        },
        required: ['measure', 'beatInMeasure', 'midi', 'durationBeats', 'hand'],
      },
    },
  },
  required: ['bpm', 'timeSignature', 'beatsPerMeasure', 'keySignature', 'measureCount', 'notes'],
};

/**
 * Parses 1 or more sheet-music page photos sequentially using Gemini 4 Hydrogen,
 * carrying over key/time signature and tempo across pages and stitching them into one SavedScore.
 */
export async function ocrScorePagesWithGemini(params: {
  apiKey: string;
  files: File[];
  customTitle?: string;
  appendTo?: SavedScore;
  onProgress?: (pageNumber: number, totalPages: number, status: string) => void;
}): Promise<SavedScore> {
  const { apiKey, files, customTitle, appendTo, onProgress } = params;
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

    const { base64, mimeType } = await fileToOptimizedBase64(files[idx]);

    const continuityContext =
      pageNum > 1
        ? `This is page ${pageNum} continuing from the previous page. Previous page context: Key=${keySignature}, TimeSignature=${timeSignature} (${beatsPerMeasure} quarter-note beats/measure), Tempo=${bpm} BPM. Inherit these unless explicitly changed on this page.`
        : `This is page 1 of a piano sheet music score. Read the title, key signature, time signature, tempo (default 96 BPM if unmarked), and all measures carefully.`;

    const prompt = [
      'You are an expert Optical Music Recognition (OMR) piano score reader.',
      continuityContext,
      'Carefully transcribe every playable note on this page (both treble/right hand and bass/left hand staves) into accurate MIDI note numbers (Middle C = C4 = 60).',
      'Apply the key signature sharps/flats and any measure accidentals accurately.',
      'For chords, give all notes in the chord the exact same measure and beatInMeasure.',
      'Number measures on this page starting at 1.',
      'Return ONLY valid JSON matching the requested schema.',
    ].join('\n');

    const response = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: [
        { type: 'text', text: prompt },
        { type: 'image', data: base64, mime_type: mimeType },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: SCORE_PAGE_SCHEMA,
      },
      store: false,
    });

    const rawText = response.output_text || '';
    let parsed: GeminiPageResponse;
    try {
      parsed = JSON.parse(rawText) as GeminiPageResponse;
    } catch {
      throw new Error(`ページ ${idx + 1} の解析結果をJSONとして読み取れませんでした。もう一度お試しください。`);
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

    for (const n of pageNotes) {
      const localMeasure = Math.max(1, Math.round(n.measure || 1));
      if (localMeasure > maxMeasureOnPage) maxMeasureOnPage = localMeasure;
      const globalMeasure = runningMeasureOffset + localMeasure;
      const beatInMeasure = Math.max(0, Number(n.beatInMeasure) || 0);
      const startBeat = (globalMeasure - 1) * beatsPerMeasure + beatInMeasure;
      const midi = Math.max(21, Math.min(108, Math.round(n.midi)));
      const durationBeats = Math.max(0.125, Math.min(16, Number(n.durationBeats) || 1));
      const hand: ScoreHand = n.hand === 'left' ? 'left' : 'right';
      const velocity = Math.max(30, Math.min(120, Math.round(n.velocity || 78)));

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
