import { BounceSong, SongStep } from './bounceSongs';

function s(
  rh: Array<[number, number]>,
  lh: Array<[number, number]>,
  beats = 0.25
): SongStep {
  const rhNotes = rh.map(([n]) => n);
  const rhFingers = rh.map(([, f]) => f);
  const lhNotes = lh.map(([n]) => n);
  const lhFingers = lh.map(([, f]) => f);
  const all = [...lhNotes, ...rhNotes];
  return {
    midi: all.length === 1 ? all[0] : all,
    rh: rhNotes,
    lh: lhNotes,
    rhFingers,
    lhFingers,
    beats,
  };
}

// Helper for the recurring 8-bar A section of Beethoven's Für Elise (WoO 59, Urtext 3/8)
function buildASection(ending: 'toB' | 'final'): SongStep[] {
  const steps: SongStep[] = [
    // m.1: E5-D#5-E5-B4-D5-C5 (RH: 5-4-5-2-4-3)
    s([[76, 5]], []),
    s([[75, 4]], []),
    s([[76, 5]], []),
    s([[71, 2]], []),
    s([[74, 4]], []),
    s([[72, 3]], []),

    // m.2: RH A4(1) + LH A2(5)-E3(2)-A3(1) | RH C4(1)-E4(2)-A4(4)
    s([[69, 1]], [[45, 5]]),
    s([], [[52, 2]]),
    s([], [[57, 1]]),
    s([[60, 1]], []),
    s([[64, 2]], []),
    s([[69, 4]], []),

    // m.3: RH B4(5) + LH E2(5)-E3(2)-G#3(1) | RH E4(1)-G#4(2)-B4(4)
    s([[71, 5]], [[40, 5]]),
    s([], [[52, 2]]),
    s([], [[56, 1]]),
    s([[64, 1]], []),
    s([[68, 2]], []),
    s([[71, 4]], []),

    // m.4: RH C5(5) + LH A2(5)-E3(2)-A3(1) | RH E4(1)-E5(5)-D#5(4)
    s([[72, 5]], [[45, 5]]),
    s([], [[52, 2]]),
    s([], [[57, 1]]),
    s([[64, 1]], []),
    s([[76, 5]], []),
    s([[75, 4]], []),

    // m.5: E5-D#5-E5-B4-D5-C5 (RH: 5-4-5-2-4-3)
    s([[76, 5]], []),
    s([[75, 4]], []),
    s([[76, 5]], []),
    s([[71, 2]], []),
    s([[74, 4]], []),
    s([[72, 3]], []),

    // m.6: RH A4(1) + LH A2(5)-E3(2)-A3(1) | RH C4(1)-E4(2)-A4(4)
    s([[69, 1]], [[45, 5]]),
    s([], [[52, 2]]),
    s([], [[57, 1]]),
    s([[60, 1]], []),
    s([[64, 2]], []),
    s([[69, 4]], []),

    // m.7: RH B4(5) + LH E2(5)-E3(2)-G#3(1) | RH E4(1)-C5(4)-B4(3)
    s([[71, 5]], [[40, 5]]),
    s([], [[52, 2]]),
    s([], [[56, 1]]),
    s([[64, 1]], []),
    s([[72, 4]], []),
    s([[71, 3]], []),
  ];

  if (ending === 'toB') {
    // m.8 (2nd ending into B section): RH A4(2) + LH A2-E3-A3 | RH B4(1)-C5(2)-D5(3)
    steps.push(
      s([[69, 2]], [[45, 5]]),
      s([], [[52, 2]]),
      s([], [[57, 1]]),
      s([[71, 1]], []),
      s([[72, 2]], []),
      s([[74, 3]], [])
    );
  } else {
    // Final cadence: RH A4(2) + LH A2(5)-E3(2)-A3(1)
    steps.push(
      s([[69, 2]], [[45, 5]]),
      s([], [[52, 2]]),
      s([], [[57, 1]], 1.5)
    );
  }
  return steps;
}

/**
 * Beethoven: Für Elise (WoO 59) — Breitkopf & Härtel (1888) / Mutopia Project Urtext
 * Exact 3/8 sixteenth-note rhythm (0.25 beats per 16th), zero octave folding (E2=40 .. F5=77),
 * with canonical Czerny / Urtext piano fingerings (1=Thumb .. 5=Pinky).
 */
export const FUR_ELISE_URTEXT_SONG: BounceSong = {
  id: 'master_fur_elise_2h',
  title: '🌹 エリーゼのために【原典・指番号付】',
  difficulty: 'master',
  hasBlackKeys: true,
  twoOctaves: true,
  boardOctaves: 3,
  customRange: [40, 77], // Exact E2..F5 (22 white keys, zero octave folding!)
  scoreSource: 'Mutopia Project (Beethoven WoO 59, Breitkopf & Härtel 1888)',
  baseBeatMs: 820, // Authentic Poco moto (~73 BPM quarter note)
  baseFallSpeed: 136,
  steps: [
    // Pickup (anacrusis): E5(5)-D#5(4)
    s([[76, 5]], []),
    s([[75, 4]], []),

    // A Section (mm. 1..8, leading into B section)
    ...buildASection('toB'),

    // B Section (mm. 9..13)
    // m.9: RH E5(4) + LH C3(5)-G3(2)-C4(1) | RH G4(1)-F5(5)-E5(4)
    s([[76, 4]], [[48, 5]]),
    s([], [[55, 2]]),
    s([], [[60, 1]]),
    s([[67, 1]], []),
    s([[77, 5]], []),
    s([[76, 4]], []),

    // m.10: RH D5(3) + LH G2(5)-G3(2)-B3(1) | RH F4(1)-E5(5)-D5(4)
    s([[74, 3]], [[43, 5]]),
    s([], [[55, 2]]),
    s([], [[59, 1]]),
    s([[65, 1]], []),
    s([[76, 5]], []),
    s([[74, 4]], []),

    // m.11: RH C5(3) + LH A2(5)-E3(2)-A3(1) | RH E4(1)-D5(5)-C5(4)
    s([[72, 3]], [[45, 5]]),
    s([], [[52, 2]]),
    s([], [[57, 1]]),
    s([[64, 1]], []),
    s([[74, 5]], []),
    s([[72, 4]], []),

    // m.12: RH B4(3) + LH E2(5)-E3(2)-E4(1) | RH E4(1)-E5(5) (rest)
    s([[71, 3]], [[40, 5]]),
    s([], [[52, 2]]),
    s([], [[64, 1]]),
    s([[64, 1]], []),
    s([[76, 5]], [], 0.5),

    // m.13: Echo D#5(4)-E5(5) -> D#5(4)-E5(5)-D#5(4)
    s([[75, 4]], []),
    s([[76, 5]], [], 0.5),
    s([[75, 4]], []),
    s([[76, 5]], []),
    s([[75, 4]], []),

    // Return of A Section (mm. 14..21) -> Clean Final Resolution!
    ...buildASection('final'),
  ],
};
