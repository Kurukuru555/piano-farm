import { GoogleGenAI } from '@google/genai';
import { SavedScore, ScoreNote } from '../types/game';
import { AbcParseResult, parseAbcNotation } from './abcParser';
import { preprocessAndSliceScorePage } from './scorePreprocess';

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

function formatGeminiError(err: unknown): string {
  if (err && typeof err === 'object') {
    const anyErr = err as { body?: string; message?: string; statusCode?: number };
    if (typeof anyErr.body === 'string' && anyErr.body.trim()) {
      try {
        const parsed = JSON.parse(anyErr.body) as {
          error?: { message?: string; status?: string };
        };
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

function scoreParseQuality(res: AbcParseResult): number {
  if (res.notes.length === 0) return -100;
  const ratio =
    res.totalCheckedMeasures > 0
      ? res.validMeasures / res.totalCheckedMeasures
      : 0;
  return res.notes.length * 0.25 + ratio * 100;
}

/**
 * 4-Stage Smartphone-Native High-Accuracy OMR Pipeline:
 * 1. Canvas preprocessing & automatic grand-staff system slicing
 * 2. Sequential per-system Gemini OCR outputting ABC Notation (V:1 Right / V:2 Left)
 * 3. In-browser ABC parsing, key-signature mapping, tie merging & per-measure beat validation
 * 4. Automatic 1-shot self-correction retry when beat validation detects rhythm mismatches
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
  let keySignature = appendTo?.keySignature || 'C';
  let runningMeasureOffset = appendTo?.totalMeasures || 0;
  const runningPageOffset = appendTo?.totalPages || 0;

  let totalValidMeasures = 0;
  let totalCheckedMeasures = 0;

  const allNotes: ScoreNote[] = appendTo ? [...appendTo.notes] : [];
  const abcChunks: string[] = appendTo?.abcText ? [appendTo.abcText] : [];

  const callGeminiAbc = async (
    base64: string,
    mimeType: string,
    promptText: string
  ): Promise<string> => {
    const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
    let lastErr: unknown = null;

    for (const modelName of modelsToTry) {
      try {
        const response = await ai.interactions.create({
          model: modelName,
          input: [
            { type: 'text', text: promptText },
            { type: 'image', data: base64, mime_type: mimeType },
          ],
          generation_config: {
            max_output_tokens: 4096,
            temperature: 0.1,
          },
        });
        const text = (response.output_text || '').trim();
        if (text) return text;
      } catch (err) {
        lastErr = err;
      }
    }
    throw new Error(formatGeminiError(lastErr));
  };

  for (let pIdx = 0; pIdx < files.length; pIdx++) {
    const pageNum = runningPageOffset + pIdx + 1;
    onProgress?.(
      pIdx + 1,
      files.length,
      `ページ ${pIdx + 1}/${files.length}: 前処理＆五線譜の段を自動分割中…`
    );

    const slices = await preprocessAndSliceScorePage(files[pIdx], rotations?.[pIdx] || 0);

    for (let sIdx = 0; sIdx < slices.length; sIdx++) {
      const slice = slices[sIdx];
      const isVeryFirst = pageNum === 1 && sIdx === 0;

      onProgress?.(
        pIdx + 1,
        files.length,
        `ページ ${pIdx + 1}/${files.length} ・ 第 ${sIdx + 1}/${slices.length} 段をABC解析中…`
      );

      const contextHint = isVeryFirst
        ? 'This is the FIRST system of the piece. Detect Title (T:), Time Signature (M:), Tempo (Q:), and Key Signature (K:) from the image.'
        : `This is system ${sIdx + 1} (continuing the piece). Inherit M:${timeSignature}, L:1/8, Q:1/4=${bpm}, K:${keySignature} unless explicitly changed in this system.`;

      const prompt = [
        'You are an expert piano Optical Music Recognition (OMR) transcriber.',
        'The image shows ONE cropped piano grand-staff system (or part of a page). If rotated, mentally orient it upright first.',
        contextHint,
        'Transcribe EVERY measure visible in this image into clean, valid ABC notation with TWO voices:',
        '- V:1 (Right hand / Treble staff)',
        '- V:2 (Left hand / Bass staff)',
        'STRICT RULES:',
        '1. Always include headers: T:, M:, L:1/8, Q:1/4=BPM, K:',
        '2. Use standard ABC octaves: C D E F G A B = C4..B4 (Middle C = C), c d e f g a b = C5..B5, C, = C3, C,, = C2.',
        '3. Every measure between | barlines MUST sum to the exact beat count of M: (use rests z for silence).',
        '4. Use [CEG] for chords and - for tied notes (e.g. A2-A2).',
        '5. Output ONLY raw ABC notation (no markdown fences, no commentary).',
      ].join('\n');

      let abcText = await callGeminiAbc(slice.base64, slice.mimeType, prompt);
      let parsed = parseAbcNotation(abcText, {
        title,
        bpm,
        timeSignature,
        beatsPerMeasure,
        keySignature,
        measureOffset: runningMeasureOffset,
        pageNumber: pageNum,
      });

      // Self-correction retry if notes are missing or beat validation fails significantly
      const failRate =
        parsed.totalCheckedMeasures > 0
          ? 1 - parsed.validMeasures / parsed.totalCheckedMeasures
          : 1;

      if (parsed.notes.length < 4 || failRate > 0.4) {
        onProgress?.(
          pIdx + 1,
          files.length,
          `ページ ${pIdx + 1}/${files.length} ・ 第 ${sIdx + 1}/${slices.length} 段の拍数を自動補正リトライ中…`
        );
        const warningSnippet = parsed.warnings.slice(0, 4).join('; ');
        const retryPrompt = [
          prompt,
          '',
          `SELF-CORRECTION: Your previous ABC output had issues (${
            parsed.notes.length < 4 ? 'almost no notes detected' : warningSnippet
          }).`,
          `Double-check EVERY measure in this image so each measure sums to exactly ${parsed.beatsPerMeasure} quarter-note beats, and include ALL V:1 and V:2 notes.`,
        ].join('\n');

        try {
          const retryAbc = await callGeminiAbc(slice.base64, slice.mimeType, retryPrompt);
          const retryParsed = parseAbcNotation(retryAbc, {
            title,
            bpm,
            timeSignature,
            beatsPerMeasure,
            keySignature,
            measureOffset: runningMeasureOffset,
            pageNumber: pageNum,
          });
          if (scoreParseQuality(retryParsed) > scoreParseQuality(parsed)) {
            abcText = retryAbc;
            parsed = retryParsed;
          }
        } catch {
          // Keep initial parsed result if retry fails
        }
      }

      if (isVeryFirst) {
        if (!title && parsed.title) title = parsed.title;
        bpm = parsed.bpm;
        timeSignature = parsed.timeSignature;
        beatsPerMeasure = parsed.beatsPerMeasure;
        keySignature = parsed.keySignature;
      }

      if (parsed.notes.length > 0) {
        allNotes.push(...parsed.notes);
        runningMeasureOffset += parsed.measureCount;
        totalValidMeasures += parsed.validMeasures;
        totalCheckedMeasures += parsed.totalCheckedMeasures;
        abcChunks.push(`% --- Page ${pageNum} System ${sIdx + 1} ---\n${abcText}`);
      }
    }
  }

  if (allNotes.length === 0) {
    throw new Error(
      '楽譜から音符を検出できませんでした。明るい場所で正面からピントを合わせて撮り直してみてください。'
    );
  }

  allNotes.sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);

  const validationSummary =
    totalCheckedMeasures > 0
      ? `拍数検算 ${totalValidMeasures}/${totalCheckedMeasures}小節 OK`
      : undefined;

  return {
    id: appendTo?.id || `score-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: title || `写真楽譜 (${new Date().toLocaleDateString('ja-JP')})`,
    source: 'ocr',
    bpm,
    timeSignature,
    beatsPerMeasure,
    keySignature,
    totalMeasures: Math.max(1, runningMeasureOffset),
    totalPages: runningPageOffset + files.length,
    createdAt: appendTo?.createdAt || Date.now(),
    notes: allNotes,
    abcText: abcChunks.join('\n\n'),
    validationSummary,
  };
}
