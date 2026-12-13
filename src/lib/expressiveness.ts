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
 * Evaluates expressiveness (0-100 points) from the sliding window of up to 100 recent notes
 * and recent damper pedal events:
 * 1. Dynamics (max 40pt): Velocity standard deviation & range (max - min)
 * 2. Two-hand balance (max 25pt): Balance of notes < 60 (below Middle C) and >= 60
 * 3. Chord / Legato (max 20pt): Ratio of notes played simultaneously or overlapping previous notes
 * 4. Pedal usage (max 15pt): Moderate CC#64 press/release transitions
 */
export function evaluateExpressiveness(
  notes: NoteRecord[],
  pedalEvents: PedalRecord[]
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

  // 1. Dynamics (max 40pt)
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

    // stdDev of ~22+ gets full 24pt; range of ~65+ gets full 16pt
    const stdScore = Math.min(24, (stdDev / 22) * 24);
    const rangeScore = Math.min(16, (range / 65) * 16);
    dynamics = Math.round(stdScore + rangeScore);
  }

  // 2. Two-hand balance (max 25pt)
  let leftCount = 0;
  let rightCount = 0;
  for (const n of windowNotes) {
    if (n.note < 60) leftCount++;
    else rightCount++;
  }
  let handBalance = 0;
  if (leftCount > 0 && rightCount > 0) {
    const minorRatio = Math.min(leftCount, rightCount) / count; // 0 to 0.5
    // Reaches full 25pt at 35%/65% or more balanced
    handBalance = Math.round(Math.min(25, (minorRatio / 0.35) * 25));
  } else {
    // Only one hand played
    handBalance = 3;
  }

  // 3. Chord / Legato (max 20pt)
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
  // 55%+ chord/legato ratio earns full 20pt
  const chordLegato = Math.round(Math.min(20, (overlapRatio / 0.55) * 20));

  // 4. Pedal usage (max 15pt)
  const oldestNoteTs = windowNotes[0].timestamp;
  const recentPedals = pedalEvents.filter((p) => p.timestamp >= oldestNoteTs - 15000);
  let pedalTransitions = 0;
  for (let i = 1; i < recentPedals.length; i++) {
    if (recentPedals[i].pressed !== recentPedals[i - 1].pressed) {
      pedalTransitions++;
    }
  }
  if (recentPedals.length === 1 && recentPedals[0].pressed) {
    pedalTransitions = 1;
  }

  let pedal = 0;
  if (pedalTransitions === 0) {
    pedal = 0;
  } else if (pedalTransitions <= 24) {
    // 6+ transitions (3 full press-release cycles) reaches full 15pt
    pedal = Math.round(Math.min(15, (pedalTransitions / 6) * 15));
  } else {
    // Slightly penalize excessive frantic pedal mashing
    pedal = Math.max(8, Math.round(15 - (pedalTransitions - 24) * 0.3));
  }

  const total = Math.max(0, Math.min(100, dynamics + handBalance + chordLegato + pedal));

  return {
    total,
    dynamics,
    handBalance,
    chordLegato,
    pedal,
    rank: scoreToQualityRank(total),
    sampleCount: count,
  };
}
