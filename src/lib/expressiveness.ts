import { ExpressivenessBreakdown, NoteRecord, PedalRecord, QualityRank } from '../types/game';

export const WINDOW_SIZE = 100;

/**
 * Anti-cheat check: returns true if the last 5 keystrokes all have the exact same note number.
 */
export function isRepeatedNoteSpam(notes: NoteRecord[]): boolean {
  if (notes.length < 5) return false;
  const last5 = notes.slice(-5);
  const target = last5[0].note;
  return last5.every((n) => n.note === target);
}

/**
 * Maps a 0-100 expressiveness score to a QualityRank.
 * 並 (0-39) / 上 (40-64) / 特選 (65-84) / 極 (85-100)
 */
export function scoreToQualityRank(score: number): QualityRank {
  if (score >= 85) return 'master';
  if (score >= 65) return 'premium';
  if (score >= 40) return 'good';
  return 'normal';
}

/**
 * Evaluates expressiveness (0-100 points) from the sliding window of up to 100 recent notes.
 * Pedal usage is intentionally excluded so pieces played without pedal can still reach 100pt:
 * 1. Dynamics (max 45pt): Velocity standard deviation & range (max - min)
 * 2. Two-hand balance (max 30pt): Balance of notes < 60 (below Middle C) and >= 60
 * 3. Chord / Legato (max 25pt): Ratio of notes played simultaneously or overlapping previous notes
 */
export function evaluateExpressiveness(
  notes: NoteRecord[],
  _pedalEvents: PedalRecord[] = []
): ExpressivenessBreakdown {
  const windowNotes = notes.slice(-WINDOW_SIZE);
  const count = windowNotes.length;

  if (count === 0) {
    return {
      total: 0,
      dynamics: 0,
      handBalance: 0,
      chordLegato: 0,
      pedal: 0,
      rank: 'normal',
      sampleCount: 0,
    };
  }

  // 1. Dynamics (max 45pt)
  let dynamics = 0;
  if (count >= 2) {
    let sum = 0;
    let minV = 127;
    let maxV = 0;
    for (const n of windowNotes) {
      sum += n.velocity;
      if (n.velocity < minV) minV = n.velocity;
      if (n.velocity > maxV) maxV = n.velocity;
    }
    const mean = sum / count;
    let varianceSum = 0;
    for (const n of windowNotes) {
      const diff = n.velocity - mean;
      varianceSum += diff * diff;
    }
    const stdDev = Math.sqrt(varianceSum / count);
    const range = maxV - minV;

    // stdDev of ~22+ gets full 27pt; range of ~65+ gets full 18pt
    const stdScore = Math.min(27, (stdDev / 22) * 27);
    const rangeScore = Math.min(18, (range / 65) * 18);
    dynamics = Math.round(stdScore + rangeScore);
  }

  // 2. Two-hand balance (max 30pt)
  let leftCount = 0;
  let rightCount = 0;
  for (const n of windowNotes) {
    if (n.note < 60) leftCount++;
    else rightCount++;
  }
  let handBalance = 0;
  if (leftCount > 0 && rightCount > 0) {
    const minorRatio = Math.min(leftCount, rightCount) / count; // 0 to 0.5
    // Reaches full 30pt at 35%/65% or more balanced
    handBalance = Math.round(Math.min(30, (minorRatio / 0.35) * 30));
  } else {
    // Only one hand played
    handBalance = 4;
  }

  // 3. Chord / Legato (max 25pt)
  let overlapNotes = 0;
  for (let i = 0; i < count; i++) {
    const curr = windowNotes[i];
    if (curr.hadOverlap) {
      overlapNotes++;
      continue;
    }
    if (i > 0) {
      const prev = windowNotes[i - 1];
      // Simultaneous chord onset within 55ms
      if (curr.timestamp - prev.timestamp <= 55) {
        overlapNotes++;
        continue;
      }
      // Previous note released after current note started (legato)
      if (prev.releasedAt !== undefined && prev.releasedAt >= curr.timestamp - 15) {
        overlapNotes++;
      }
    }
  }
  const overlapRatio = overlapNotes / count;
  // 55%+ chord/legato ratio earns full 25pt
  const chordLegato = Math.round(Math.min(25, (overlapRatio / 0.55) * 25));

  const total = Math.max(0, Math.min(100, dynamics + handBalance + chordLegato));

  return {
    total,
    dynamics,
    handBalance,
    chordLegato,
    pedal: 0,
    rank: scoreToQualityRank(total),
    sampleCount: count,
  };
}
