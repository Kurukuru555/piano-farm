import { MASTER_CLASSIC_SONGS } from './masterClassicSongs';

export type SongDifficulty = 'easy' | 'normal' | 'challenge' | 'master';

export interface SongStep {
  midi: number | number[]; // Single note or simultaneous chord/two-hand notes!
  rh?: number[]; // Optional Right-Hand staff notes (for Master two-hand scores)
  lh?: number[]; // Optional Left-Hand staff notes (for Master two-hand scores)
  rhFingers?: number[]; // Optional 1..5 piano fingerings aligned 1:1 with `rh`
  lhFingers?: number[]; // Optional 1..5 piano fingerings aligned 1:1 with `lh`
  beats: number; // relative beat duration until next note
}

export interface BounceSong {
  id: string;
  title: string;
  difficulty: SongDifficulty;
  hasBlackKeys: boolean;
  twoOctaves: boolean;
  boardOctaves?: 1 | 2 | 3; // 1 = C4..C5, 2 = C4..B5, 3 = C3..B5 (for two-hand / wide range)
  customRange?: [number, number]; // Optional exact [minMidi, maxMidi] white-key range (e.g. [40, 77] = E2..F5)
  scoreSource?: string; // Attribution for public-domain score source
  baseBeatMs: number; // 1.0x beat duration in ms
  baseFallSpeed: number; // 1.0x ball fall speed in px/s
  steps: SongStep[];
}

export const BOUNCE_SONGS: BounceSong[] = [
  // ==================== ★ かんたん (5曲・白鍵1オクターブ) ====================
  {
    id: 'twinkle',
    title: '✨ きらきら星',
    difficulty: 'easy',
    hasBlackKeys: false,
    twoOctaves: false,
    baseBeatMs: 740,
    baseFallSpeed: 122,
    steps: [
      { midi: 60, beats: 1 }, { midi: 60, beats: 1 }, { midi: 67, beats: 1 }, { midi: 67, beats: 1 },
      { midi: 69, beats: 1 }, { midi: 69, beats: 1 }, { midi: 67, beats: 2 },
      { midi: 65, beats: 1 }, { midi: 65, beats: 1 }, { midi: 64, beats: 1 }, { midi: 64, beats: 1 },
      { midi: 62, beats: 1 }, { midi: 62, beats: 1 }, { midi: 60, beats: 2 },
      { midi: 67, beats: 1 }, { midi: 67, beats: 1 }, { midi: 65, beats: 1 }, { midi: 65, beats: 1 },
      { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 62, beats: 2 },
      { midi: 67, beats: 1 }, { midi: 67, beats: 1 }, { midi: 65, beats: 1 }, { midi: 65, beats: 1 },
      { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 62, beats: 2 },
    ],
  },
  {
    id: 'frog',
    title: '🐸 かえるの合唱',
    difficulty: 'easy',
    hasBlackKeys: false,
    twoOctaves: false,
    baseBeatMs: 720,
    baseFallSpeed: 122,
    steps: [
      { midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 },
      { midi: 64, beats: 1 }, { midi: 62, beats: 1 }, { midi: 60, beats: 2 },
      { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 67, beats: 1 }, { midi: 69, beats: 1 },
      { midi: 67, beats: 1 }, { midi: 65, beats: 1 }, { midi: 64, beats: 2 },
      { midi: 60, beats: 2 }, { midi: 60, beats: 2 }, { midi: 60, beats: 2 }, { midi: 60, beats: 2 },
      { midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 },
      { midi: 64, beats: 1 }, { midi: 62, beats: 1 }, { midi: 60, beats: 2 },
    ],
  },
  {
    id: 'tulip',
    title: '🌷 チューリップ',
    difficulty: 'easy',
    hasBlackKeys: false,
    twoOctaves: false,
    baseBeatMs: 740,
    baseFallSpeed: 122,
    steps: [
      { midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 64, beats: 2 },
      { midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 64, beats: 2 },
      { midi: 67, beats: 1 }, { midi: 64, beats: 1 }, { midi: 62, beats: 1 }, { midi: 60, beats: 1 },
      { midi: 62, beats: 1 }, { midi: 64, beats: 1 }, { midi: 62, beats: 2 },
      { midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 64, beats: 2 },
      { midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 64, beats: 2 },
      { midi: 67, beats: 1 }, { midi: 64, beats: 1 }, { midi: 62, beats: 1 }, { midi: 60, beats: 1 },
      { midi: 62, beats: 1 }, { midi: 64, beats: 1 }, { midi: 60, beats: 2 },
    ],
  },
  {
    id: 'butterfly',
    title: '🦋 ちょうちょう',
    difficulty: 'easy',
    hasBlackKeys: false,
    twoOctaves: false,
    baseBeatMs: 730,
    baseFallSpeed: 124,
    steps: [
      { midi: 67, beats: 1 }, { midi: 64, beats: 1 }, { midi: 64, beats: 2 },
      { midi: 65, beats: 1 }, { midi: 62, beats: 1 }, { midi: 62, beats: 2 },
      { midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 },
      { midi: 67, beats: 1 }, { midi: 67, beats: 1 }, { midi: 67, beats: 2 },
      { midi: 67, beats: 1 }, { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 64, beats: 1 },
      { midi: 65, beats: 1 }, { midi: 62, beats: 1 }, { midi: 62, beats: 2 },
      { midi: 60, beats: 1 }, { midi: 64, beats: 1 }, { midi: 67, beats: 1 }, { midi: 67, beats: 1 },
      { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 64, beats: 2 },
    ],
  },
  {
    id: 'bee',
    title: '🐝 ぶんぶんぶん',
    difficulty: 'easy',
    hasBlackKeys: false,
    twoOctaves: false,
    baseBeatMs: 720,
    baseFallSpeed: 124,
    steps: [
      { midi: 67, beats: 1 }, { midi: 65, beats: 1 }, { midi: 64, beats: 2 },
      { midi: 62, beats: 1 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 62, beats: 1 }, { midi: 60, beats: 2 },
      { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 67, beats: 1 }, { midi: 64, beats: 1 },
      { midi: 62, beats: 1 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 62, beats: 1 },
      { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 67, beats: 1 }, { midi: 64, beats: 1 },
      { midi: 62, beats: 1 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 62, beats: 1 },
      { midi: 67, beats: 1 }, { midi: 65, beats: 1 }, { midi: 64, beats: 2 },
      { midi: 62, beats: 1 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 62, beats: 1 }, { midi: 60, beats: 2 },
    ],
  },

  // ==================== ★★ ふつう (6曲・白鍵名曲) ====================
  {
    id: 'ode_to_joy',
    title: '🎶 よろこびの歌',
    difficulty: 'normal',
    hasBlackKeys: false,
    twoOctaves: false,
    baseBeatMs: 660,
    baseFallSpeed: 138,
    steps: [
      { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 67, beats: 1 },
      { midi: 67, beats: 1 }, { midi: 65, beats: 1 }, { midi: 64, beats: 1 }, { midi: 62, beats: 1 },
      { midi: 60, beats: 1 }, { midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 64, beats: 1 },
      { midi: 64, beats: 1.5 }, { midi: 62, beats: 0.5 }, { midi: 62, beats: 2 },
      { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 67, beats: 1 },
      { midi: 67, beats: 1 }, { midi: 65, beats: 1 }, { midi: 64, beats: 1 }, { midi: 62, beats: 1 },
      { midi: 60, beats: 1 }, { midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 64, beats: 1 },
      { midi: 62, beats: 1.5 }, { midi: 60, beats: 0.5 }, { midi: 60, beats: 2 },
    ],
  },
  {
    id: 'saints',
    title: '🎺 聖者の行進',
    difficulty: 'normal',
    hasBlackKeys: false,
    twoOctaves: false,
    baseBeatMs: 650,
    baseFallSpeed: 140,
    steps: [
      { midi: 60, beats: 1 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 67, beats: 2.5 },
      { midi: 60, beats: 1 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 67, beats: 2.5 },
      { midi: 60, beats: 1 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 67, beats: 1.5 },
      { midi: 64, beats: 1.5 }, { midi: 60, beats: 1.5 }, { midi: 64, beats: 1.5 }, { midi: 62, beats: 2.5 },
      { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 62, beats: 1 }, { midi: 60, beats: 1.5 },
      { midi: 60, beats: 1 }, { midi: 64, beats: 1.5 }, { midi: 67, beats: 1.5 }, { midi: 67, beats: 1 },
      { midi: 65, beats: 2 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 67, beats: 1.5 },
      { midi: 64, beats: 1.5 }, { midi: 62, beats: 1.5 }, { midi: 60, beats: 2.5 },
    ],
  },
  {
    id: 'minuet',
    title: '🎹 メヌエット (ハ長調)',
    difficulty: 'normal',
    hasBlackKeys: false,
    twoOctaves: false,
    baseBeatMs: 660,
    baseFallSpeed: 140,
    steps: [
      { midi: 67, beats: 1.5 }, { midi: 60, beats: 0.75 }, { midi: 62, beats: 0.75 }, { midi: 64, beats: 0.75 }, { midi: 65, beats: 0.75 },
      { midi: 67, beats: 1.5 }, { midi: 60, beats: 1.5 }, { midi: 60, beats: 1.5 },
      { midi: 69, beats: 1.5 }, { midi: 65, beats: 0.75 }, { midi: 67, beats: 0.75 }, { midi: 69, beats: 0.75 }, { midi: 71, beats: 0.75 },
      { midi: 72, beats: 1.5 }, { midi: 60, beats: 1.5 }, { midi: 60, beats: 1.5 },
      { midi: 65, beats: 1.5 }, { midi: 67, beats: 0.75 }, { midi: 65, beats: 0.75 }, { midi: 64, beats: 0.75 }, { midi: 62, beats: 0.75 },
      { midi: 64, beats: 1.5 }, { midi: 65, beats: 0.75 }, { midi: 64, beats: 0.75 }, { midi: 62, beats: 0.75 }, { midi: 60, beats: 0.75 },
      { midi: 62, beats: 1.5 }, { midi: 64, beats: 0.75 }, { midi: 62, beats: 0.75 }, { midi: 60, beats: 0.75 }, { midi: 62, beats: 2.0 },
    ],
  },
  {
    id: 'happy_birthday',
    title: '🎂 ハッピーバースデー',
    difficulty: 'normal',
    hasBlackKeys: false,
    twoOctaves: true, // Authentic G4..G5 range!
    baseBeatMs: 680,
    baseFallSpeed: 136,
    steps: [
      { midi: 67, beats: 0.75 }, { midi: 67, beats: 0.5 }, { midi: 69, beats: 1.25 }, { midi: 67, beats: 1.25 }, { midi: 72, beats: 1.25 }, { midi: 71, beats: 2.25 },
      { midi: 67, beats: 0.75 }, { midi: 67, beats: 0.5 }, { midi: 69, beats: 1.25 }, { midi: 67, beats: 1.25 }, { midi: 74, beats: 1.25 }, { midi: 72, beats: 2.25 },
      { midi: 67, beats: 0.75 }, { midi: 67, beats: 0.5 }, { midi: 79, beats: 1.25 }, { midi: 76, beats: 1.25 }, { midi: 72, beats: 1.25 }, { midi: 71, beats: 1.25 }, { midi: 69, beats: 2.0 },
      { midi: 77, beats: 0.75 }, { midi: 77, beats: 0.5 }, { midi: 76, beats: 1.25 }, { midi: 72, beats: 1.25 }, { midi: 74, beats: 1.25 }, { midi: 72, beats: 2.5 },
    ],
  },
  {
    id: 'jingle_bells',
    title: '🔔 ジングルベル',
    difficulty: 'normal',
    hasBlackKeys: false,
    twoOctaves: false,
    baseBeatMs: 640,
    baseFallSpeed: 142,
    steps: [
      { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 64, beats: 2 },
      { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 64, beats: 2 },
      { midi: 64, beats: 1 }, { midi: 67, beats: 1 }, { midi: 60, beats: 1.25 }, { midi: 62, beats: 0.75 }, { midi: 64, beats: 2.5 },
      { midi: 65, beats: 1 }, { midi: 65, beats: 1 }, { midi: 65, beats: 1.25 }, { midi: 65, beats: 0.75 },
      { midi: 65, beats: 1 }, { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 64, beats: 1 },
      { midi: 67, beats: 1 }, { midi: 67, beats: 1 }, { midi: 65, beats: 1 }, { midi: 62, beats: 1 }, { midi: 60, beats: 2.5 },
    ],
  },
  {
    id: 'sakura',
    title: '🌸 さくらさくら',
    difficulty: 'normal',
    hasBlackKeys: false,
    twoOctaves: false,
    baseBeatMs: 700,
    baseFallSpeed: 132,
    steps: [
      { midi: 69, beats: 1 }, { midi: 69, beats: 1 }, { midi: 71, beats: 2 },
      { midi: 69, beats: 1 }, { midi: 69, beats: 1 }, { midi: 71, beats: 2 },
      { midi: 69, beats: 1 }, { midi: 71, beats: 1 }, { midi: 72, beats: 1 }, { midi: 71, beats: 1 },
      { midi: 69, beats: 1 }, { midi: 71, beats: 0.75 }, { midi: 69, beats: 0.75 }, { midi: 65, beats: 2 },
      { midi: 64, beats: 1 }, { midi: 60, beats: 1 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 },
      { midi: 64, beats: 1 }, { midi: 64, beats: 0.75 }, { midi: 60, beats: 0.75 }, { midi: 71, beats: 2 },
      { midi: 69, beats: 1 }, { midi: 69, beats: 1 }, { midi: 71, beats: 2 },
      { midi: 69, beats: 1 }, { midi: 69, beats: 1 }, { midi: 71, beats: 2 },
    ],
  },

  // ==================== ★★★ むずかしい (5曲・黒鍵＆本格2オクターブ) ====================
  {
    id: 'fur_elise',
    title: '🌹 エリーゼのために',
    difficulty: 'challenge',
    hasBlackKeys: true,
    twoOctaves: true, // Authentic C4..E5 range!
    baseBeatMs: 620,
    baseFallSpeed: 150,
    steps: [
      { midi: 76, beats: 0.75 }, { midi: 75, beats: 0.75 }, { midi: 76, beats: 0.75 }, { midi: 75, beats: 0.75 },
      { midi: 76, beats: 0.75 }, { midi: 71, beats: 0.75 }, { midi: 74, beats: 0.75 }, { midi: 72, beats: 0.75 },
      { midi: 69, beats: 1.75 },
      { midi: 60, beats: 0.75 }, { midi: 64, beats: 0.75 }, { midi: 69, beats: 0.75 }, { midi: 71, beats: 1.75 },
      { midi: 64, beats: 0.75 }, { midi: 68, beats: 0.75 }, { midi: 71, beats: 0.75 }, { midi: 72, beats: 1.75 },
      { midi: 76, beats: 0.75 }, { midi: 75, beats: 0.75 }, { midi: 76, beats: 0.75 }, { midi: 75, beats: 0.75 },
      { midi: 76, beats: 0.75 }, { midi: 71, beats: 0.75 }, { midi: 74, beats: 0.75 }, { midi: 72, beats: 0.75 },
      { midi: 69, beats: 2.0 },
    ],
  },
  {
    id: 'turkish_march',
    title: '⚡ トルコ行進曲',
    difficulty: 'challenge',
    hasBlackKeys: true,
    twoOctaves: true, // Authentic E4..F5 range!
    baseBeatMs: 600,
    baseFallSpeed: 155,
    steps: [
      { midi: 71, beats: 0.65 }, { midi: 69, beats: 0.65 }, { midi: 68, beats: 0.65 }, { midi: 69, beats: 0.65 },
      { midi: 72, beats: 1.6 },
      { midi: 74, beats: 0.65 }, { midi: 72, beats: 0.65 }, { midi: 71, beats: 0.65 }, { midi: 72, beats: 0.65 },
      { midi: 76, beats: 1.6 },
      { midi: 77, beats: 0.65 }, { midi: 76, beats: 0.65 }, { midi: 75, beats: 0.65 }, { midi: 76, beats: 0.65 },
      { midi: 71, beats: 0.65 }, { midi: 69, beats: 0.65 }, { midi: 68, beats: 0.65 }, { midi: 69, beats: 0.65 },
      { midi: 72, beats: 1.5 }, { midi: 69, beats: 1.0 }, { midi: 72, beats: 1.0 }, { midi: 67, beats: 1.0 },
      { midi: 69, beats: 1.0 }, { midi: 67, beats: 1.0 }, { midi: 66, beats: 1.0 }, { midi: 64, beats: 2.0 },
    ],
  },
  {
    id: 'flea_waltz',
    title: '🐱 ねこふんじゃった',
    difficulty: 'challenge',
    hasBlackKeys: true,
    twoOctaves: true, // Authentic F4..F#5 range!
    baseBeatMs: 610,
    baseFallSpeed: 152,
    steps: [
      { midi: 75, beats: 0.7 }, { midi: 73, beats: 0.7 }, { midi: 66, beats: 1.2 }, { midi: 66, beats: 1.2 },
      { midi: 75, beats: 0.7 }, { midi: 73, beats: 0.7 }, { midi: 66, beats: 1.2 }, { midi: 66, beats: 1.2 },
      { midi: 75, beats: 0.7 }, { midi: 73, beats: 0.7 }, { midi: 66, beats: 1.0 }, { midi: 75, beats: 0.7 }, { midi: 73, beats: 0.7 }, { midi: 66, beats: 1.0 },
      { midi: 68, beats: 0.8 }, { midi: 66, beats: 0.8 }, { midi: 65, beats: 1.2 }, { midi: 65, beats: 1.2 },
      { midi: 75, beats: 0.7 }, { midi: 73, beats: 0.7 }, { midi: 65, beats: 1.2 }, { midi: 65, beats: 1.2 },
      { midi: 75, beats: 0.7 }, { midi: 73, beats: 0.7 }, { midi: 65, beats: 1.0 }, { midi: 75, beats: 0.7 }, { midi: 73, beats: 0.7 }, { midi: 65, beats: 1.0 },
      { midi: 66, beats: 0.9 }, { midi: 70, beats: 1.8 },
    ],
  },
  {
    id: 'canon',
    title: '🎼 カノン (パッヘルベル)',
    difficulty: 'challenge',
    hasBlackKeys: true,
    twoOctaves: true, // Authentic A4..A5 range!
    baseBeatMs: 660,
    baseFallSpeed: 146,
    steps: [
      { midi: 78, beats: 1.5 }, { midi: 76, beats: 1.5 }, { midi: 74, beats: 1.5 }, { midi: 73, beats: 1.5 },
      { midi: 71, beats: 1.5 }, { midi: 69, beats: 1.5 }, { midi: 71, beats: 1.5 }, { midi: 73, beats: 1.5 },
      { midi: 74, beats: 0.75 }, { midi: 78, beats: 0.75 }, { midi: 81, beats: 0.75 }, { midi: 79, beats: 0.75 },
      { midi: 78, beats: 0.75 }, { midi: 74, beats: 0.75 }, { midi: 78, beats: 0.75 }, { midi: 76, beats: 0.75 },
      { midi: 74, beats: 0.75 }, { midi: 71, beats: 0.75 }, { midi: 74, beats: 0.75 }, { midi: 69, beats: 0.75 },
      { midi: 79, beats: 0.75 }, { midi: 78, beats: 0.75 }, { midi: 76, beats: 0.75 }, { midi: 74, beats: 0.75 },
      { midi: 78, beats: 1.0 }, { midi: 76, beats: 1.0 }, { midi: 74, beats: 2.0 },
    ],
  },
  {
    id: 'entertainer',
    title: '🎭 エンターテイナー',
    difficulty: 'challenge',
    hasBlackKeys: true,
    twoOctaves: true, // Authentic D4..E5 range!
    baseBeatMs: 610,
    baseFallSpeed: 152,
    steps: [
      { midi: 62, beats: 0.75 }, { midi: 63, beats: 0.75 }, { midi: 64, beats: 0.75 }, { midi: 72, beats: 1.25 },
      { midi: 64, beats: 0.75 }, { midi: 72, beats: 1.25 }, { midi: 64, beats: 0.75 }, { midi: 72, beats: 1.75 },
      { midi: 72, beats: 0.75 }, { midi: 74, beats: 0.75 }, { midi: 75, beats: 0.75 }, { midi: 76, beats: 0.75 },
      { midi: 72, beats: 0.75 }, { midi: 74, beats: 0.75 }, { midi: 76, beats: 1.25 }, { midi: 71, beats: 0.75 }, { midi: 74, beats: 0.75 }, { midi: 72, beats: 1.5 },
      { midi: 62, beats: 0.75 }, { midi: 63, beats: 0.75 }, { midi: 64, beats: 0.75 }, { midi: 72, beats: 1.25 },
      { midi: 64, beats: 0.75 }, { midi: 72, beats: 1.25 }, { midi: 64, beats: 0.75 }, { midi: 72, beats: 1.75 },
      { midi: 69, beats: 0.75 }, { midi: 67, beats: 0.75 }, { midi: 64, beats: 0.75 }, { midi: 60, beats: 2.0 },
    ],
  },
  ...MASTER_CLASSIC_SONGS,
];

export const BOUNCE_SONGS_BY_DIFFICULTY: Record<SongDifficulty, BounceSong[]> = {
  easy: BOUNCE_SONGS.filter((s) => s.difficulty === 'easy'),
  normal: BOUNCE_SONGS.filter((s) => s.difficulty === 'normal'),
  challenge: BOUNCE_SONGS.filter((s) => s.difficulty === 'challenge'),
  master: BOUNCE_SONGS.filter((s) => s.difficulty === 'master'),
};
