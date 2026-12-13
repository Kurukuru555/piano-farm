import { SavedScore, ScoreHand, ScoreNote } from '../types/game';

export interface AbcParseResult {
  title: string;
  bpm: number;
  timeSignature: string;
  beatsPerMeasure: number;
  keySignature: string;
  measureCount: number;
  validMeasures: number;
  totalCheckedMeasures: number;
  warnings: string[];
  notes: ScoreNote[];
}

const BASE_SEMITONE: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

// Map key signatures (major & minor) to number of sharps (+) or flats (-)
const KEY_FIFTHS: Record<string, number> = {
  C: 0, Am: 0,
  G: 1, Em: 1,
  D: 2, Bm: 2,
  A: 3, 'F#m': 3,
  E: 4, 'C#m': 4,
  B: 5, 'G#m': 5,
  'F#': 6, 'D#m': 6,
  'C#': 7, 'A#m': 7,
  F: -1, Dm: -1,
  Bb: -2, Gm: -2,
  Eb: -3, Cm: -3,
  Ab: -4, Fm: -4,
  Db: -5, Bbm: -5,
  Gb: -6, Ebm: -6,
  Cb: -7, Abm: -7,
};

const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];

function getKeyAccidentals(keyRaw: string): Record<string, number> {
  const cleaned = keyRaw
    .trim()
    .replace(/\s*major$/i, '')
    .replace(/\s*maj$/i, '')
    .replace(/\s*minor$/i, 'm')
    .replace(/\s*min$/i, 'm')
    .replace(/\s+/g, '');

  const normKey =
    cleaned.length >= 1
      ? cleaned[0].toUpperCase() + cleaned.slice(1)
      : 'C';

  const fifths = KEY_FIFTHS[normKey] ?? 0;
  const map: Record<string, number> = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 };
  if (fifths > 0) {
    for (let i = 0; i < Math.min(7, fifths); i++) map[SHARP_ORDER[i]] = 1;
  } else if (fifths < 0) {
    for (let i = 0; i < Math.min(7, -fifths); i++) map[FLAT_ORDER[i]] = -1;
  }
  return map;
}

function parseTimeSignature(mStr: string): { timeSignature: string; beatsPerMeasure: number } {
  const t = mStr.trim();
  if (t === 'C') return { timeSignature: '4/4', beatsPerMeasure: 4 };
  if (t === 'C|') return { timeSignature: '2/2', beatsPerMeasure: 4 };
  const match = t.match(/(\d+)\s*\/\s*(\d+)/);
  if (!match) return { timeSignature: '4/4', beatsPerMeasure: 4 };
  const num = Number(match[1]);
  const den = Number(match[2]);
  // Quarter-note beats per measure (e.g. 4/4 -> 4, 3/4 -> 3, 6/8 -> 3)
  const beatsPerMeasure = (num * 4) / Math.max(1, den);
  return { timeSignature: `${num}/${den}`, beatsPerMeasure };
}

function parseUnitLengthBeats(lStr: string): number {
  const match = lStr.trim().match(/(\d+)\s*\/\s*(\d+)/);
  if (!match) return 0.5; // default 1/8 = 0.5 quarter beats
  return (Number(match[1]) * 4) / Math.max(1, Number(match[2]));
}

function parseTempoBpm(qStr: string): number {
  const eqMatch = qStr.match(/(\d+)\s*\/\s*(\d+)\s*=\s*(\d+)/);
  if (eqMatch) {
    const unitBeats = (Number(eqMatch[1]) * 4) / Math.max(1, Number(eqMatch[2]));
    return Math.max(35, Math.min(220, Math.round(Number(eqMatch[3]) * unitBeats)));
  }
  const numMatch = qStr.match(/(\d+)/);
  if (numMatch) {
    return Math.max(35, Math.min(220, Number(numMatch[1])));
  }
  return 96;
}

function parseDurationMultiplier(str: string): number {
  if (!str) return 1;
  if (str === '/') return 0.5;
  if (str === '//') return 0.25;
  const slashIdx = str.indexOf('/');
  if (slashIdx === -1) {
    const n = Number(str);
    return Number.isFinite(n) && n > 0 ? n : 1;
  }
  const numPart = str.slice(0, slashIdx);
  const denPart = str.slice(slashIdx + 1);
  const num = numPart ? Number(numPart) : 1;
  const den = denPart ? Number(denPart) : 2;
  if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0) return 1;
  return num / den;
}

function abcPitchToMidi(
  accidental: string,
  letter: string,
  octaveMarks: string,
  keyAcc: Record<string, number>,
  measureAcc: Record<string, number>
): number {
  const upper = letter.toUpperCase();
  const isLower = letter === letter.toLowerCase();
  let octave = isLower ? 5 : 4;
  for (const ch of octaveMarks) {
    if (ch === "'") octave++;
    else if (ch === ',') octave--;
  }

  const pitchKey = `${upper}${octave}`;
  let alter: number;
  if (accidental === '^') {
    alter = 1;
    measureAcc[pitchKey] = alter;
  } else if (accidental === '^^') {
    alter = 2;
    measureAcc[pitchKey] = alter;
  } else if (accidental === '_') {
    alter = -1;
    measureAcc[pitchKey] = alter;
  } else if (accidental === '__') {
    alter = -2;
    measureAcc[pitchKey] = alter;
  } else if (accidental === '=') {
    alter = 0;
    measureAcc[pitchKey] = 0;
  } else if (measureAcc[pitchKey] !== undefined) {
    alter = measureAcc[pitchKey];
  } else {
    alter = keyAcc[upper] ?? 0;
  }

  const midi = (octave + 1) * 12 + (BASE_SEMITONE[upper] ?? 0) + alter;
  return Math.max(21, Math.min(108, midi));
}

/**
 * Parses an ABC notation string (single-voice or 2-voice piano V:1 / V:2),
 * applies key signatures & per-measure accidentals, merges tied notes,
 * and validates beat counts per measure.
 */
export function parseAbcNotation(
  abcText: string,
  defaults?: {
    title?: string;
    bpm?: number;
    timeSignature?: string;
    beatsPerMeasure?: number;
    keySignature?: string;
    measureOffset?: number;
    pageNumber?: number;
  }
): AbcParseResult {
  let title = defaults?.title || '';
  let bpm = defaults?.bpm || 96;
  let timeSignature = defaults?.timeSignature || '4/4';
  let beatsPerMeasure = defaults?.beatsPerMeasure || 4;
  let unitLengthBeats = 0.5; // default L:1/8
  let keySignature = defaults?.keySignature || 'C';
  const measureOffset = defaults?.measureOffset || 0;
  const pageNumber = defaults?.pageNumber || 1;

  const voiceLines: Record<ScoreHand, string[]> = { right: [], left: [] };
  let currentHand: ScoreHand = 'right';

  const lines = abcText
    .replace(/^```[a-zA-Z]*\s*/gm, '')
    .replace(/```$/gm, '')
    .split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.replace(/%.*$/, '').trim();
    if (!line) continue;

    if (/^T:\s*/i.test(line)) {
      const t = line.replace(/^T:\s*/i, '').trim();
      if (t && !title) title = t;
      continue;
    }
    if (/^M:\s*/i.test(line)) {
      const parsedM = parseTimeSignature(line.replace(/^M:\s*/i, ''));
      timeSignature = parsedM.timeSignature;
      beatsPerMeasure = parsedM.beatsPerMeasure;
      continue;
    }
    if (/^L:\s*/i.test(line)) {
      unitLengthBeats = parseUnitLengthBeats(line.replace(/^L:\s*/i, ''));
      continue;
    }
    if (/^Q:\s*/i.test(line)) {
      bpm = parseTempoBpm(line.replace(/^Q:\s*/i, ''));
      continue;
    }
    if (/^K:\s*/i.test(line)) {
      keySignature = line.replace(/^K:\s*/i, '').trim() || 'C';
      continue;
    }
    if (/^V:\s*/i.test(line)) {
      const vBody = line.replace(/^V:\s*/i, '').trim();
      if (/^2|left|bass|lh/i.test(vBody)) currentHand = 'left';
      else currentHand = 'right';
      continue;
    }
    if (/^[A-Za-z]:/.test(line)) {
      // Other header fields (X:, C:, etc.)
      continue;
    }

    // Inline [V:1] / [V:2] prefix
    const inlineVoice = line.match(/^\[V:\s*([^\]]+)\]\s*(.*)$/i);
    if (inlineVoice) {
      currentHand = /^2|left|bass|lh/i.test(inlineVoice[1].trim()) ? 'left' : 'right';
      if (inlineVoice[2].trim()) voiceLines[currentHand].push(inlineVoice[2].trim());
      continue;
    }

    voiceLines[currentHand].push(line);
  }

  const keyAcc = getKeyAccidentals(keySignature);
  const allNotes: ScoreNote[] = [];
  const warnings: string[] = [];
  let maxLocalMeasures = 1;
  let validMeasures = 0;
  let totalCheckedMeasures = 0;

  const parseVoice = (hand: ScoreHand, joinedMusic: string) => {
    if (!joinedMusic.trim()) return;

    // Strip decorations (!f!, !p!, +mf+), quoted chord symbols ("Am"), slurs ( ), grace notes {...}
    const cleaned = joinedMusic
      .replace(/![^!]*!/g, ' ')
      .replace(/\+[^+]+\+/g, ' ')
      .replace(/"[^"]*"/g, ' ')
      .replace(/\{[^}]*\}/g, ' ')
      .replace(/\[[A-Za-z]:[^\]]*\]/g, ' ');

    // Split by barlines (|, ||, |], :|, |:, ::)
    const rawMeasures = cleaned
      .split(/\||:\||\|:|::|\|\]|\[\|/)
      .map((m) => m.trim())
      .filter((m) => m.length > 0);

    if (rawMeasures.length > maxLocalMeasures) {
      maxLocalMeasures = rawMeasures.length;
    }

    // Pending tied notes: midi -> ScoreNote reference
    const pendingTies = new Map<number, ScoreNote>();

    for (let mIdx = 0; mIdx < rawMeasures.length; mIdx++) {
      const measureText = rawMeasures[mIdx];
      const globalMeasure = measureOffset + mIdx + 1;
      const measureStartBeat = (globalMeasure - 1) * beatsPerMeasure;
      const measureAcc: Record<string, number> = {};

      let beatCursor = 0;
      let i = 0;
      let tupletRemaining = 0;
      let tupletFactor = 1;
      let pendingBroken: '>' | '<' | null = null;
      let lastAddedNotes: ScoreNote[] = [];

      while (i < measureText.length) {
        const ch = measureText[i];

        // Whitespace or slurs
        if (/\s|\(|\)/.test(ch)) {
          // Check triplet/tuplet like (3
          if (ch === '(' && i + 1 < measureText.length && /[2-9]/.test(measureText[i + 1])) {
            const n = Number(measureText[i + 1]);
            tupletRemaining = n;
            tupletFactor = n === 3 ? 2 / 3 : n === 2 ? 1.5 : 2 / n;
            i += 2;
            continue;
          }
          i++;
          continue;
        }

        // Broken rhythm > or <
        if (ch === '>' || ch === '<') {
          if (lastAddedNotes.length > 0) {
            const prevFactor = ch === '>' ? 1.5 : 0.5;
            const prevDur = lastAddedNotes[0].durationBeats;
            const diff = prevDur * (prevFactor - 1);
            for (const ln of lastAddedNotes) {
              ln.durationBeats = Math.max(0.125, ln.durationBeats * prevFactor);
            }
            beatCursor += diff;
          }
          pendingBroken = ch;
          i++;
          continue;
        }

        // Rest: z or x or Z
        if (ch === 'z' || ch === 'x' || ch === 'Z') {
          i++;
          let durStr = '';
          while (i < measureText.length && /[0-9/]/.test(measureText[i])) {
            durStr += measureText[i++];
          }
          let dur =
            ch === 'Z'
              ? beatsPerMeasure * parseDurationMultiplier(durStr)
              : unitLengthBeats * parseDurationMultiplier(durStr);
          if (tupletRemaining > 0) {
            dur *= tupletFactor;
            tupletRemaining--;
          }
          if (pendingBroken) {
            dur *= pendingBroken === '>' ? 0.5 : 1.5;
            pendingBroken = null;
          }
          beatCursor += dur;
          lastAddedNotes = [];
          continue;
        }

        // Chord [...]
        if (ch === '[') {
          const closeIdx = measureText.indexOf(']', i + 1);
          if (closeIdx === -1) {
            i++;
            continue;
          }
          const inner = measureText.slice(i + 1, closeIdx);
          i = closeIdx + 1;
          let chordDurStr = '';
          while (i < measureText.length && /[0-9/]/.test(measureText[i])) {
            chordDurStr += measureText[i++];
          }
          let isTied = false;
          if (i < measureText.length && measureText[i] === '-') {
            isTied = true;
            i++;
          }

          let chordDur = unitLengthBeats * parseDurationMultiplier(chordDurStr);
          if (tupletRemaining > 0) {
            chordDur *= tupletFactor;
            tupletRemaining--;
          }
          if (pendingBroken) {
            chordDur *= pendingBroken === '>' ? 0.5 : 1.5;
            pendingBroken = null;
          }

          // Parse individual notes inside [...]
          const noteRegex = /(\^\^|\^|__|_|=)?([A-Ga-g])([',]*)([0-9/]*)?(-)?/g;
          const chordNotes: ScoreNote[] = [];
          let match: RegExpExecArray | null;
          while ((match = noteRegex.exec(inner)) !== null) {
            const [, acc = '', letter, oct = '', innerDurStr = '', innerTie] = match;
            const midi = abcPitchToMidi(acc, letter, oct, keyAcc, measureAcc);
            const noteDur = innerDurStr
              ? unitLengthBeats * parseDurationMultiplier(innerDurStr)
              : chordDur;
            const tied = isTied || Boolean(innerTie);

            const prevTie = pendingTies.get(midi);
            if (prevTie) {
              prevTie.durationBeats += noteDur;
              if (!tied) pendingTies.delete(midi);
              chordNotes.push(prevTie);
            } else {
              const sn: ScoreNote = {
                midi,
                startBeat: measureStartBeat + beatCursor,
                durationBeats: Math.max(0.125, noteDur),
                velocity: hand === 'right' ? 82 : 70,
                hand,
                measure: globalMeasure,
                page: pageNumber,
              };
              allNotes.push(sn);
              chordNotes.push(sn);
              if (tied) pendingTies.set(midi, sn);
            }
          }

          beatCursor += chordDur;
          lastAddedNotes = chordNotes;
          continue;
        }

        // Single note
        const singleMatch = measureText
          .slice(i)
          .match(/^(\^\^|\^|__|_|=)?([A-Ga-g])([',]*)([0-9/]*)?(-)?/);
        if (singleMatch) {
          const [full, acc = '', letter, oct = '', durStr = '', tieMark] = singleMatch;
          i += full.length;

          const midi = abcPitchToMidi(acc, letter, oct, keyAcc, measureAcc);
          let dur = unitLengthBeats * parseDurationMultiplier(durStr);
          if (tupletRemaining > 0) {
            dur *= tupletFactor;
            tupletRemaining--;
          }
          if (pendingBroken) {
            dur *= pendingBroken === '>' ? 0.5 : 1.5;
            pendingBroken = null;
          }
          const tied = Boolean(tieMark);

          const prevTie = pendingTies.get(midi);
          if (prevTie) {
            prevTie.durationBeats += dur;
            if (!tied) pendingTies.delete(midi);
            lastAddedNotes = [prevTie];
          } else {
            const sn: ScoreNote = {
              midi,
              startBeat: measureStartBeat + beatCursor,
              durationBeats: Math.max(0.125, dur),
              velocity: hand === 'right' ? 82 : 70,
              hand,
              measure: globalMeasure,
              page: pageNumber,
            };
            allNotes.push(sn);
            lastAddedNotes = [sn];
            if (tied) pendingTies.set(midi, sn);
          }

          beatCursor += dur;
          continue;
        }

        // Unknown symbol -> skip safely
        i++;
      }

      // Measure beat validation (skip pickup measure 1 and final measure tolerance)
      totalCheckedMeasures++;
      const diff = Math.abs(beatCursor - beatsPerMeasure);
      const isEdgeMeasure = mIdx === 0 || mIdx === rawMeasures.length - 1;
      if (diff <= 0.15 || (isEdgeMeasure && beatCursor > 0 && beatCursor <= beatsPerMeasure + 0.15)) {
        validMeasures++;
      } else {
        warnings.push(
          `${hand === 'right' ? '右手' : '左手'} ${globalMeasure}小節目: 拍数 ${beatCursor.toFixed(
            2
          )}拍（基準 ${beatsPerMeasure}拍）`
        );
      }
    }
  };

  parseVoice('right', voiceLines.right.join(' '));
  parseVoice('left', voiceLines.left.join(' '));

  allNotes.sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);

  return {
    title,
    bpm,
    timeSignature,
    beatsPerMeasure,
    keySignature,
    measureCount: maxLocalMeasures,
    validMeasures,
    totalCheckedMeasures,
    warnings,
    notes: allNotes,
  };
}

function encodeVarLen(value: number): number[] {
  let v = Math.max(0, Math.floor(value));
  const bytes = [v & 0x7f];
  v >>= 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return bytes;
}

/**
 * Exports a SavedScore into a 2-track (Right Hand + Left Hand) Standard MIDI File (.mid, Format 1).
 */
export function exportScoreToSmf(score: SavedScore): Blob {
  const tpqn = 480;
  const usPerQuarter = Math.round(60_000_000 / Math.max(35, score.bpm));

  const buildTrack = (notes: ScoreNote[], includeTempo: boolean): number[] => {
    const evs: Array<{ tick: number; bytes: number[] }> = [];
    if (includeTempo) {
      evs.push({
        tick: 0,
        bytes: [
          0xff,
          0x51,
          0x03,
          (usPerQuarter >> 16) & 0xff,
          (usPerQuarter >> 8) & 0xff,
          usPerQuarter & 0xff,
        ],
      });
    }

    for (const n of notes) {
      const startTick = Math.max(0, Math.round(n.startBeat * tpqn));
      const endTick = Math.max(startTick + 30, Math.round((n.startBeat + n.durationBeats) * tpqn));
      evs.push({ tick: startTick, bytes: [0x90, n.midi & 0x7f, n.velocity & 0x7f] });
      evs.push({ tick: endTick, bytes: [0x80, n.midi & 0x7f, 0x00] });
    }

    evs.sort((a, b) => a.tick - b.tick || a.bytes[0] - b.bytes[0]);

    const trackBytes: number[] = [];
    let lastTick = 0;
    for (const ev of evs) {
      const delta = Math.max(0, ev.tick - lastTick);
      lastTick = ev.tick;
      trackBytes.push(...encodeVarLen(delta), ...ev.bytes);
    }
    trackBytes.push(0x00, 0xff, 0x2f, 0x00);

    const len = trackBytes.length;
    return [
      0x4d, 0x54, 0x72, 0x6b,
      (len >> 24) & 0xff,
      (len >> 16) & 0xff,
      (len >> 8) & 0xff,
      len & 0xff,
      ...trackBytes,
    ];
  };

  const rightTrack = buildTrack(
    score.notes.filter((n) => n.hand === 'right'),
    true
  );
  const leftTrack = buildTrack(
    score.notes.filter((n) => n.hand === 'left'),
    false
  );

  const header = [
    0x4d, 0x54, 0x68, 0x64,
    0x00, 0x00, 0x00, 0x06,
    0x00, 0x01, // Format 1 (multi-track)
    0x00, 0x02, // 2 tracks (Right & Left)
    (tpqn >> 8) & 0xff,
    tpqn & 0xff,
  ];

  return new Blob([new Uint8Array([...header, ...rightTrack, ...leftTrack])], {
    type: 'audio/midi',
  });
}

export function downloadScoreAsMidi(score: SavedScore): void {
  const blob = exportScoreToSmf(score);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = score.title.replace(/[\\/:*?"<>|]/g, '_');
  a.href = url;
  a.download = `${safeName || 'piano-score'}.mid`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
