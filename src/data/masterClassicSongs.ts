import { BounceSong } from './bounceSongs';

/**
 * 100% Public-Domain Classical Masterpieces (Master Tier: Two-Hand / 3-Octave)
 * - Pachelbel (d. 1706): Canon in D
 * - Beethoven (d. 1827): Moonlight Sonata Op.27 No.2, Symphony No.5 "Fate"
 * - Chopin (d. 1849): Nocturne Op.9 No.2
 */
export const MASTER_CLASSIC_SONGS: BounceSong[] = [
  // 1. Pachelbel's Canon in D (Two-Hand, 3-Octave C3..B5)
  {
    id: 'master_canon_2h',
    title: '🎼 カノン【両手・原調D】',
    difficulty: 'master',
    hasBlackKeys: true,
    twoOctaves: true,
    boardOctaves: 3,
    baseBeatMs: 650,
    baseFallSpeed: 138,
    steps: [
      // Theme 1: Iconic descending melody over the 8-note bass ground (D-A-B-F#-G-D-G-A)
      { midi: [50, 78], beats: 1.5 }, // D3 + F#5
      { midi: [57, 76], beats: 1.5 }, // A3 + E5
      { midi: [59, 74], beats: 1.5 }, // B3 + D5
      { midi: [54, 73], beats: 1.5 }, // F#3 + C#5
      { midi: [55, 71], beats: 1.5 }, // G3 + B4
      { midi: [50, 69], beats: 1.5 }, // D3 + A4
      { midi: [55, 71], beats: 1.5 }, // G3 + B4
      { midi: [57, 73], beats: 1.5 }, // A3 + C#5

      // Theme 2: Flowing 8th-note variation over ground bass
      { midi: [50, 74], beats: 0.75 }, { midi: 78, beats: 0.75 },
      { midi: [57, 81], beats: 0.75 }, { midi: 79, beats: 0.75 },
      { midi: [59, 78], beats: 0.75 }, { midi: 74, beats: 0.75 },
      { midi: [54, 78], beats: 0.75 }, { midi: 76, beats: 0.75 },
      { midi: [55, 74], beats: 0.75 }, { midi: 71, beats: 0.75 },
      { midi: [50, 74], beats: 0.75 }, { midi: 69, beats: 0.75 },
      { midi: [55, 71], beats: 0.75 }, { midi: 74, beats: 0.75 },
      { midi: [57, 73], beats: 0.75 }, { midi: 76, beats: 0.75 },

      // Theme 3: Soaring climax arpeggios
      { midi: [50, 74], beats: 0.65 }, { midi: 73, beats: 0.65 }, { midi: 74, beats: 0.65 },
      { midi: [57, 76], beats: 0.65 }, { midi: 73, beats: 0.65 }, { midi: 76, beats: 0.65 },
      { midi: [59, 74], beats: 0.65 }, { midi: 78, beats: 0.65 }, { midi: 81, beats: 0.65 },
      { midi: [54, 81], beats: 0.65 }, { midi: 78, beats: 0.65 }, { midi: 76, beats: 0.65 },
      { midi: [55, 74], beats: 0.65 }, { midi: 71, beats: 0.65 }, { midi: 79, beats: 0.65 },
      { midi: [50, 78], beats: 0.65 }, { midi: 74, beats: 0.65 }, { midi: 78, beats: 0.65 },
      { midi: [55, 79], beats: 0.75 }, { midi: 78, beats: 0.75 },
      { midi: [57, 76], beats: 0.75 }, { midi: 73, beats: 0.75 },
      { midi: [50, 66, 74], beats: 2.5 }, // Grand D major resolution
    ],
  },

  // 2. Beethoven's Moonlight Sonata 1st Mvt (Two-Hand, 3-Octave C# minor)
  {
    id: 'master_moonlight_2h',
    title: '🌙 月光ソナタ 第1楽章【両手】',
    difficulty: 'master',
    hasBlackKeys: true,
    twoOctaves: true,
    boardOctaves: 3,
    baseBeatMs: 640,
    baseFallSpeed: 132,
    steps: [
      // Bar 1: C#m (C#3 + G#4-C#5-E5 triplets)
      { midi: [49, 68], beats: 0.75 }, { midi: 73, beats: 0.75 }, { midi: 76, beats: 0.75 },
      { midi: 68, beats: 0.75 }, { midi: 73, beats: 0.75 }, { midi: 76, beats: 0.75 },
      // Bar 2: C#m/B (B3? B2->B3=59 + G#4-C#5-E5)
      { midi: [59, 68], beats: 0.75 }, { midi: 73, beats: 0.75 }, { midi: 76, beats: 0.75 },
      { midi: 68, beats: 0.75 }, { midi: 73, beats: 0.75 }, { midi: 76, beats: 0.75 },
      // Bar 3: A major -> D major (Neapolitan)
      { midi: [57, 69], beats: 0.75 }, { midi: 73, beats: 0.75 }, { midi: 76, beats: 0.75 },
      { midi: [54, 69], beats: 0.75 }, { midi: 74, beats: 0.75 }, { midi: 78, beats: 0.75 },
      // Bar 4: G#7 -> C#m
      { midi: [56, 68], beats: 0.75 }, { midi: 72, beats: 0.75 }, { midi: 78, beats: 0.75 },
      { midi: [49, 68], beats: 0.75 }, { midi: 73, beats: 0.75 }, { midi: 76, beats: 0.75 },

      // Bar 5: Iconic haunting dotted melody enters on G#5 (80)!
      { midi: [49, 68, 80], beats: 0.75 }, { midi: 73, beats: 0.75 }, { midi: 76, beats: 0.75 },
      { midi: 68, beats: 0.75 }, { midi: 73, beats: 0.75 }, { midi: [76, 80], beats: 0.75 },
      // Bar 6: G#5 -> A5 -> G#5
      { midi: [56, 68, 80], beats: 0.75 }, { midi: 75, beats: 0.75 }, { midi: 78, beats: 0.75 },
      { midi: [68, 81], beats: 0.75 }, { midi: 75, beats: 0.75 }, { midi: [78, 80], beats: 0.75 },
      // Bar 7: C#m melody descends gently
      { midi: [49, 68, 76], beats: 0.75 }, { midi: 73, beats: 0.75 }, { midi: 76, beats: 0.75 },
      { midi: [54, 69, 78], beats: 0.75 }, { midi: 73, beats: 0.75 }, { midi: 78, beats: 0.75 },
      // Bar 8: Cadence G#7 -> C#m
      { midi: [56, 68, 75], beats: 0.85 }, { midi: 72, beats: 0.85 }, { midi: 75, beats: 0.85 },
      { midi: [49, 61, 68, 73], beats: 2.5 },
    ],
  },

  // 3. Chopin's Nocturne Op.9 No.2 (Two-Hand, 3-Octave Eb Major)
  {
    id: 'master_nocturne_2h',
    title: '🌹 ショパン・ノクターン【両手】',
    difficulty: 'master',
    hasBlackKeys: true,
    twoOctaves: true,
    boardOctaves: 3,
    baseBeatMs: 660,
    baseFallSpeed: 134,
    steps: [
      // Pickup Bb4 -> G5 (classic opening leap!)
      { midi: 70, beats: 1.0 },
      { midi: [51, 79], beats: 1.5 }, // Eb3 + G5
      { midi: [58, 77], beats: 0.75 }, // Bb3 + F5
      { midi: [63, 79], beats: 0.75 }, // Eb4 + G5
      { midi: [51, 77], beats: 1.0 }, // Eb3 + F5
      { midi: [58, 75], beats: 1.0 }, // Bb3 + Eb5
      { midi: [62, 70], beats: 1.0 }, // D4 + Bb4

      // Bar 2: Ascending longing phrase (G5 -> C6? keep within B5: Eb5 -> C5 -> Bb4 -> G5)
      { midi: [55, 79], beats: 1.5 }, // G3 + G5
      { midi: [60, 77], beats: 0.75 }, // C4 + F5
      { midi: [63, 75], beats: 0.75 }, // Eb4 + Eb5
      { midi: [53, 74], beats: 1.0 }, // F3 + D5
      { midi: [58, 72], beats: 1.0 }, // Bb3 + C5
      { midi: [62, 74], beats: 1.0 }, // D4 + D5

      // Bar 3: Lyrical Eb -> Ab -> Bb7
      { midi: [51, 75], beats: 1.5 }, // Eb3 + Eb5
      { midi: [58, 74], beats: 0.75 }, // Bb3 + D5
      { midi: [63, 75], beats: 0.75 }, // Eb4 + Eb5
      { midi: [56, 80], beats: 1.5 }, // Ab3 + Ab5
      { midi: [60, 79], beats: 0.75 }, // C4 + G5
      { midi: [63, 77], beats: 0.75 }, // Eb4 + F5

      // Bar 4: Ornamental cadence
      { midi: [58, 75], beats: 0.75 }, // Bb3 + Eb5
      { midi: 77, beats: 0.65 }, // F5
      { midi: 79, beats: 0.65 }, // G5
      { midi: [58, 77], beats: 1.0 }, // Bb3 + F5
      { midi: [62, 74], beats: 1.0 }, // D4 + D5
      { midi: [51, 63, 75], beats: 2.5 }, // Warm Eb major ending
    ],
  },

  // 4. Beethoven's Symphony No.5 "Fate" 1st Mvt (Two-Hand, 3-Octave C Minor)
  {
    id: 'master_fate_2h',
    title: '⚡ 運命 第1楽章【両手・迫力版】',
    difficulty: 'master',
    hasBlackKeys: true,
    twoOctaves: true,
    boardOctaves: 3,
    baseBeatMs: 560,
    baseFallSpeed: 152,
    steps: [
      // Motif 1: Da-da-da-DAAA! (G-G-G-Eb)
      { midi: [55, 67], beats: 0.55 },
      { midi: [55, 67], beats: 0.55 },
      { midi: [55, 67], beats: 0.55 },
      { midi: [51, 63], beats: 2.2 },

      // Motif 2: Da-da-da-DAAA! (F-F-F-D)
      { midi: [53, 65], beats: 0.55 },
      { midi: [53, 65], beats: 0.55 },
      { midi: [53, 65], beats: 0.55 },
      { midi: [50, 62], beats: 2.2 },

      // Dramatic rapid string echoes in C minor
      { midi: [48, 67], beats: 0.55 }, { midi: 67, beats: 0.55 }, { midi: 67, beats: 0.55 }, { midi: [51, 63], beats: 1.2 },
      { midi: [53, 68], beats: 0.55 }, { midi: 68, beats: 0.55 }, { midi: 68, beats: 0.55 }, { midi: [55, 67], beats: 1.2 },
      { midi: [48, 72], beats: 0.55 }, { midi: 72, beats: 0.55 }, { midi: 72, beats: 0.55 }, { midi: [55, 71], beats: 1.4 },

      // Ascending heroic tension!
      { midi: [55, 74], beats: 0.55 }, { midi: 74, beats: 0.55 }, { midi: 74, beats: 0.55 }, { midi: [48, 75], beats: 1.2 },
      { midi: [53, 77], beats: 0.55 }, { midi: 77, beats: 0.55 }, { midi: 77, beats: 0.55 }, { midi: [55, 79], beats: 1.4 },

      // Final thunderous Fate motif in high octave!
      { midi: [55, 79], beats: 0.55 },
      { midi: [55, 79], beats: 0.55 },
      { midi: [55, 79], beats: 0.55 },
      { midi: [51, 75], beats: 1.6 },
      { midi: [53, 77], beats: 0.55 },
      { midi: [53, 77], beats: 0.55 },
      { midi: [53, 77], beats: 0.55 },
      { midi: [50, 74], beats: 1.6 },
      { midi: [48, 60, 67, 72], beats: 2.5 }, // Mighty C minor finale!
    ],
  },
];
