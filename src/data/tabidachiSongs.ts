import { BounceSong, SongStep } from './bounceSongs';

interface RawMeasureStep {
  rh: number | number[]; // C-major melody note(s) (60..79)
  lhEasy?: number; // Simple single-note left-hand bass in C major (48..59)
  lhOrig?: number | number[]; // Richer left-hand bass/harmony in C major (48..60)
  beats: number;
}

// Full-chorus sequence of "旅立ちの日に (小学校Ver)" authored in C major (transpose -2 for original Bb major)
const TABIDACHI_BASE_C: RawMeasureStep[] = [
  // --- イントロ (前奏) ---
  { rh: 67, lhEasy: 48, lhOrig: [48, 55], beats: 1 },
  { rh: 72, beats: 1 },
  { rh: 71, lhEasy: 55, lhOrig: [55, 59], beats: 1 },
  { rh: 67, beats: 1 },
  { rh: 69, lhEasy: 57, lhOrig: [57, 60], beats: 1 },
  { rh: 67, beats: 1 },
  { rh: 64, lhEasy: 52, lhOrig: [52, 59], beats: 1 },
  { rh: 62, beats: 1 },
  { rh: 60, lhEasy: 53, lhOrig: [53, 57], beats: 1 },
  { rh: 64, beats: 0.75 },
  { rh: 67, beats: 0.75 },
  { rh: 72, lhEasy: 48, lhOrig: [48, 55], beats: 1.5 },
  { rh: 74, lhEasy: 50, lhOrig: [50, 57], beats: 1 },
  { rh: 72, beats: 1 },
  { rh: 71, lhEasy: 55, lhOrig: [55, 59], beats: 1.5 },
  { rh: 67, beats: 1.5 },

  // --- Aメロ 1 (白い光の中に〜君は飛び立つ) ---
  { rh: 67, lhEasy: 48, lhOrig: [48, 55], beats: 0.75 },
  { rh: 67, beats: 0.75 },
  { rh: 67, beats: 1 },
  { rh: 69, lhEasy: 55, lhOrig: [55, 59], beats: 0.75 },
  { rh: 67, beats: 0.75 },
  { rh: 64, beats: 1.25 },
  { rh: 62, lhEasy: 57, lhOrig: [57, 60], beats: 0.75 },
  { rh: 64, beats: 0.75 },
  { rh: 67, beats: 1 },
  { rh: 69, lhEasy: 52, lhOrig: [52, 55], beats: 0.75 },
  { rh: 67, beats: 0.75 },
  { rh: 64, beats: 1.5 },

  { rh: 60, lhEasy: 53, lhOrig: [53, 57], beats: 0.75 },
  { rh: 62, beats: 0.75 },
  { rh: 64, beats: 1 },
  { rh: 64, lhEasy: 48, lhOrig: [48, 52], beats: 0.75 },
  { rh: 67, beats: 0.75 },
  { rh: 69, beats: 1 },
  { rh: 72, lhEasy: 50, lhOrig: [50, 57], beats: 0.75 },
  { rh: 71, beats: 0.75 },
  { rh: 69, beats: 1 },
  { rh: 67, lhEasy: 55, lhOrig: [55, 59], beats: 2 },

  { rh: 69, lhEasy: 53, lhOrig: [53, 57], beats: 0.75 },
  { rh: 67, beats: 0.75 },
  { rh: 64, lhEasy: 48, lhOrig: [48, 55], beats: 1 },
  { rh: 62, lhEasy: 55, lhOrig: [55, 59], beats: 0.75 },
  { rh: 64, beats: 0.75 },
  { rh: 60, lhEasy: 48, lhOrig: [48, 55], beats: 2 },

  // --- Aメロ 2 (限りなく青い空に〜ふり返ることもせず) ---
  { rh: 67, lhEasy: 48, lhOrig: [48, 55], beats: 0.75 },
  { rh: 67, beats: 0.75 },
  { rh: 67, beats: 1 },
  { rh: 69, lhEasy: 55, lhOrig: [55, 59], beats: 0.75 },
  { rh: 67, beats: 0.75 },
  { rh: 64, beats: 1.25 },
  { rh: 62, lhEasy: 57, lhOrig: [57, 60], beats: 0.75 },
  { rh: 64, beats: 0.75 },
  { rh: 67, beats: 1 },
  { rh: 69, lhEasy: 52, lhOrig: [52, 55], beats: 0.75 },
  { rh: 67, beats: 0.75 },
  { rh: 64, beats: 1.5 },

  { rh: 60, lhEasy: 53, lhOrig: [53, 57], beats: 0.75 },
  { rh: 62, beats: 0.75 },
  { rh: 64, beats: 1 },
  { rh: 67, lhEasy: 48, lhOrig: [48, 55], beats: 0.75 },
  { rh: 69, beats: 0.75 },
  { rh: 72, beats: 1 },
  { rh: 71, lhEasy: 50, lhOrig: [50, 57], beats: 0.75 },
  { rh: 69, beats: 0.75 },
  { rh: 67, beats: 1 },
  { rh: 69, lhEasy: 55, lhOrig: [55, 59], beats: 0.75 },
  { rh: 67, beats: 0.75 },
  { rh: 64, beats: 1.25 },
  { rh: 62, lhEasy: 55, lhOrig: [55, 59], beats: 0.75 },
  { rh: 64, beats: 0.75 },
  { rh: 67, beats: 1 },
  { rh: 62, beats: 1 },
  { rh: 60, lhEasy: 48, lhOrig: [48, 55], beats: 2 },

  // --- Bメロ (勇気を翼にこめて〜夢をたくして) ---
  { rh: 69, lhEasy: 53, lhOrig: [53, 57], beats: 1 },
  { rh: 69, beats: 0.75 },
  { rh: 71, beats: 0.75 },
  { rh: 72, lhEasy: 48, lhOrig: [48, 55], beats: 1 },
  { rh: 67, beats: 1 },
  { rh: 65, lhEasy: 50, lhOrig: [50, 57], beats: 0.75 },
  { rh: 67, beats: 0.75 },
  { rh: 69, beats: 1 },
  { rh: 67, lhEasy: 55, lhOrig: [55, 59], beats: 1.75 },

  { rh: 69, lhEasy: 53, lhOrig: [53, 57], beats: 1 },
  { rh: 69, beats: 0.75 },
  { rh: 71, beats: 0.75 },
  { rh: 72, lhEasy: 48, lhOrig: [48, 55], beats: 1 },
  { rh: 74, beats: 1 },
  { rh: 72, lhEasy: 57, lhOrig: [57, 60], beats: 1 },
  { rh: 71, beats: 1 },
  { rh: 67, lhEasy: 55, lhOrig: [55, 59], beats: 1.75 },

  { rh: 69, lhEasy: 53, lhOrig: [53, 57], beats: 0.75 },
  { rh: 71, beats: 0.75 },
  { rh: 72, beats: 1 },
  { rh: 74, lhEasy: 50, lhOrig: [50, 57], beats: 1 },
  { rh: 76, beats: 1 },
  { rh: 74, lhEasy: 55, lhOrig: [55, 59], beats: 1 },
  { rh: 72, beats: 1 },
  { rh: 71, beats: 1 },
  { rh: 67, lhEasy: 55, lhOrig: [55, 59], beats: 1.75 },

  // --- サビ 1 (いま 別れのとき 飛び立とう 未来信じて〜大空に) ---
  { rh: 76, lhEasy: 48, lhOrig: [48, 55], beats: 1.5 },
  { rh: 74, beats: 0.5 },
  { rh: 72, lhEasy: 55, lhOrig: [55, 59], beats: 1 },
  { rh: 67, beats: 1 },
  { rh: 69, lhEasy: 57, lhOrig: [57, 60], beats: 1 },
  { rh: 67, beats: 1 },
  { rh: 64, lhEasy: 52, lhOrig: [52, 55], beats: 1.75 },

  { rh: 65, lhEasy: 53, lhOrig: [53, 57], beats: 0.75 },
  { rh: 67, beats: 0.75 },
  { rh: 69, beats: 1 },
  { rh: 72, lhEasy: 48, lhOrig: [48, 55], beats: 1 },
  { rh: 71, beats: 1 },
  { rh: 69, lhEasy: 50, lhOrig: [50, 57], beats: 0.75 },
  { rh: 71, beats: 0.75 },
  { rh: 72, beats: 1 },
  { rh: 74, lhEasy: 55, lhOrig: [55, 59], beats: 1.75 },

  { rh: 76, lhEasy: 48, lhOrig: [48, 55], beats: 1.5 },
  { rh: 74, beats: 0.5 },
  { rh: 72, lhEasy: 55, lhOrig: [55, 59], beats: 1 },
  { rh: 67, beats: 1 },
  { rh: 69, lhEasy: 57, lhOrig: [57, 60], beats: 1 },
  { rh: 71, beats: 1 },
  { rh: 72, lhEasy: 52, lhOrig: [52, 55], beats: 1.75 },

  { rh: 74, lhEasy: 53, lhOrig: [53, 57], beats: 0.75 },
  { rh: 76, beats: 0.75 },
  { rh: 77, beats: 1 },
  { rh: 76, lhEasy: 48, lhOrig: [48, 55], beats: 1 },
  { rh: 74, beats: 1 },
  { rh: 72, lhEasy: 50, lhOrig: [50, 57], beats: 0.75 },
  { rh: 74, beats: 0.75 },
  { rh: 76, lhEasy: 55, lhOrig: [55, 59], beats: 1 },
  { rh: 74, beats: 1 },
  { rh: 72, lhEasy: 48, lhOrig: [48, 55], beats: 2.25 },

  // --- 2番・回想パート (懐かしい友の声〜泣いたあのとき) ---
  { rh: 67, lhEasy: 48, lhOrig: [48, 55], beats: 0.75 },
  { rh: 69, beats: 0.75 },
  { rh: 72, beats: 1 },
  { rh: 71, lhEasy: 55, lhOrig: [55, 59], beats: 0.75 },
  { rh: 69, beats: 0.75 },
  { rh: 67, beats: 1 },
  { rh: 65, lhEasy: 53, lhOrig: [53, 57], beats: 0.75 },
  { rh: 67, beats: 0.75 },
  { rh: 69, beats: 1 },
  { rh: 67, lhEasy: 48, lhOrig: [48, 55], beats: 1.75 },

  { rh: 64, lhEasy: 57, lhOrig: [57, 60], beats: 0.75 },
  { rh: 67, beats: 0.75 },
  { rh: 69, beats: 1 },
  { rh: 72, lhEasy: 53, lhOrig: [53, 57], beats: 0.75 },
  { rh: 71, beats: 0.75 },
  { rh: 69, beats: 1 },
  { rh: 67, lhEasy: 50, lhOrig: [50, 57], beats: 1 },
  { rh: 69, beats: 1 },
  { rh: 74, lhEasy: 55, lhOrig: [55, 59], beats: 2 },

  // --- 大サビ (クライマックス・フルコーラス) ---
  { rh: [76, 72], lhEasy: 48, lhOrig: [48, 55], beats: 1.5 },
  { rh: 74, beats: 0.5 },
  { rh: 72, lhEasy: 55, lhOrig: [55, 59], beats: 1 },
  { rh: 67, beats: 1 },
  { rh: [69, 64], lhEasy: 57, lhOrig: [57, 60], beats: 1 },
  { rh: 67, beats: 1 },
  { rh: 64, lhEasy: 52, lhOrig: [52, 55], beats: 1.75 },

  { rh: 65, lhEasy: 53, lhOrig: [53, 57], beats: 0.75 },
  { rh: 67, beats: 0.75 },
  { rh: 69, beats: 1 },
  { rh: 72, lhEasy: 48, lhOrig: [48, 55], beats: 1 },
  { rh: 71, beats: 1 },
  { rh: 69, lhEasy: 50, lhOrig: [50, 57], beats: 0.75 },
  { rh: 71, beats: 0.75 },
  { rh: 72, beats: 1 },
  { rh: [74, 71], lhEasy: 55, lhOrig: [55, 59], beats: 1.75 },

  { rh: [76, 72], lhEasy: 48, lhOrig: [48, 55], beats: 1.5 },
  { rh: 74, beats: 0.5 },
  { rh: 72, lhEasy: 55, lhOrig: [55, 59], beats: 1 },
  { rh: 67, beats: 1 },
  { rh: 69, lhEasy: 57, lhOrig: [57, 60], beats: 1 },
  { rh: 71, beats: 1 },
  { rh: [72, 67], lhEasy: 52, lhOrig: [52, 55], beats: 1.75 },

  { rh: 74, lhEasy: 53, lhOrig: [53, 57], beats: 0.75 },
  { rh: 76, beats: 0.75 },
  { rh: [77, 72], beats: 1 },
  { rh: 76, lhEasy: 48, lhOrig: [48, 55], beats: 1 },
  { rh: 74, beats: 1 },
  { rh: 72, lhEasy: 50, lhOrig: [50, 57], beats: 0.75 },
  { rh: 74, beats: 0.75 },
  { rh: [76, 71], lhEasy: 55, lhOrig: [55, 59], beats: 1.25 },
  { rh: 74, beats: 1.25 },
  { rh: [72, 67], lhEasy: 48, lhOrig: [48, 55], beats: 2.5 },

  // --- アウトロ (感動のフィナーレ) ---
  { rh: 69, lhEasy: 53, lhOrig: [53, 57], beats: 1 },
  { rh: 72, beats: 1 },
  { rh: 74, lhEasy: 55, lhOrig: [55, 59], beats: 1.5 },
  { rh: 71, beats: 1 },
  { rh: [72, 64], lhEasy: 48, lhOrig: [48, 55], beats: 3.0 },
];

function transposeNote(midi: number, shift: number): number {
  let n = midi + shift;
  while (n < 48) n += 12;
  while (n > 83) n -= 12;
  return n;
}

function buildArrangement(opts: {
  transpose: number; // 0 = C major (EASY), -2 = Bb major (ORIGINAL)
  twoHands: boolean;
  richHarmony: boolean;
}): SongStep[] {
  return TABIDACHI_BASE_C.map((item) => {
    const rhList = Array.isArray(item.rh)
      ? opts.richHarmony
        ? item.rh
        : [item.rh[0]]
      : [item.rh];

    const notes: number[] = [];

    if (opts.twoHands) {
      if (opts.richHarmony && item.lhOrig !== undefined) {
        const lhList = Array.isArray(item.lhOrig) ? item.lhOrig : [item.lhOrig];
        for (const n of lhList) notes.push(transposeNote(n, opts.transpose));
      } else if (item.lhEasy !== undefined) {
        notes.push(transposeNote(item.lhEasy, opts.transpose));
      }
    }

    for (const n of rhList) {
      const transposed = transposeNote(n, opts.transpose);
      if (!notes.includes(transposed)) {
        notes.push(transposed);
      }
    }

    return {
      midi: notes.length === 1 ? notes[0] : notes,
      beats: item.beats,
    };
  });
}

export const TABIDACHI_MASTER_SONGS: BounceSong[] = [
  {
    id: 'tabidachi_1h_easy',
    title: '🌸 旅立ちの日に【片手 EASY】',
    difficulty: 'master',
    hasBlackKeys: false,
    twoOctaves: true,
    boardOctaves: 2, // C4..B5 (white keys!)
    baseBeatMs: 650,
    baseFallSpeed: 138,
    steps: buildArrangement({ transpose: 0, twoHands: false, richHarmony: false }),
  },
  {
    id: 'tabidachi_2h_easy',
    title: '🌸 旅立ちの日に【両手 EASY】',
    difficulty: 'master',
    hasBlackKeys: false,
    twoOctaves: true,
    boardOctaves: 3, // C3..B5 (Left C3-B3 + Right C4-B5)
    baseBeatMs: 680,
    baseFallSpeed: 134,
    steps: buildArrangement({ transpose: 0, twoHands: true, richHarmony: false }),
  },
  {
    id: 'tabidachi_1h_orig',
    title: '🎓 旅立ちの日に【片手 オリジナル】',
    difficulty: 'master',
    hasBlackKeys: true,
    twoOctaves: true,
    boardOctaves: 3, // Original Bb major (Bb3..Eb5)
    baseBeatMs: 620,
    baseFallSpeed: 146,
    steps: buildArrangement({ transpose: -2, twoHands: false, richHarmony: true }),
  },
  {
    id: 'tabidachi_2h_orig',
    title: '👑 旅立ちの日に【両手 オリジナル】',
    difficulty: 'master',
    hasBlackKeys: true,
    twoOctaves: true,
    boardOctaves: 3, // Original Bb major full two-hand chorus!
    baseBeatMs: 650,
    baseFallSpeed: 142,
    steps: buildArrangement({ transpose: -2, twoHands: true, richHarmony: true }),
  },
];
