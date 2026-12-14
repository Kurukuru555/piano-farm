export interface ChordDef {
  symbol: string; // e.g. 'C', 'Am', 'G7', 'FM7'
  typeLabel: string; // e.g. 'メジャー', 'マイナー', 'セブンス'
  notes: number[]; // Exact MIDI notes within C4(60)..B5(83) for 2-octave keyboard guide
  noteNames: string[]; // Japanese solfege labels matching `notes`
  pitchClasses: number[]; // Unique pitch classes (0..11) for octave/inversion-agnostic matching
  enemyKind: 'goomba' | 'koopa' | 'spiny' | 'fireball';
}

export type GuideLevel = 'full' | 'notes' | 'none';

export interface StageConfig {
  world: 1 | 2 | 3;
  indexInWorld: number; // 1..5
  code: string; // '1-1' .. '3-5'
  title: string;
  subtitle: string;
  defaultGuide: GuideLevel; // 'full'=keys+notes, 'notes'=notes on screen only (no key light), 'none'=chord symbol only
  isBoss: boolean;
  totalEnemies: number;
  speedPx: number;
  spawnMs: number;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  brickStroke: string;
  chords: ChordDef[];
}

const NOTE_JA: Record<number, string> = {
  0: 'ド',
  1: 'ド#',
  2: 'レ',
  3: 'ミ♭',
  4: 'ミ',
  5: 'ファ',
  6: 'ファ#',
  7: 'ソ',
  8: 'ソ#',
  9: 'ラ',
  10: 'シ♭',
  11: 'シ',
};

function makeChord(
  symbol: string,
  typeLabel: string,
  notes: number[],
  enemyKind: ChordDef['enemyKind']
): ChordDef {
  const pitchClasses = Array.from(new Set(notes.map((n) => ((n % 12) + 12) % 12)));
  const noteNames = notes.map((n) => NOTE_JA[((n % 12) + 12) % 12]);
  return {
    symbol,
    typeLabel,
    notes,
    noteNames,
    pitchClasses,
    enemyKind,
  };
}

// --- Chord Library (all fit cleanly in C4=60 .. B5=83, 2 octaves) ---
const C_MAJ = (k: ChordDef['enemyKind'] = 'goomba') => makeChord('C', 'メジャー', [60, 64, 67], k);
const F_MAJ = (k: ChordDef['enemyKind'] = 'goomba') => makeChord('F', 'メジャー', [65, 69, 72], k);
const G_MAJ = (k: ChordDef['enemyKind'] = 'goomba') => makeChord('G', 'メジャー', [67, 71, 74], k);
const D_MAJ = (k: ChordDef['enemyKind'] = 'koopa') => makeChord('D', 'メジャー', [62, 66, 69], k);
const E_MAJ = (k: ChordDef['enemyKind'] = 'koopa') => makeChord('E', 'メジャー', [64, 68, 71], k);
const A_MAJ = (k: ChordDef['enemyKind'] = 'koopa') => makeChord('A', 'メジャー', [69, 73, 76], k);
const B_MAJ = (k: ChordDef['enemyKind'] = 'spiny') => makeChord('B', 'メジャー', [71, 75, 78], k);
const Bb_MAJ = (k: ChordDef['enemyKind'] = 'koopa') => makeChord('B♭', 'メジャー', [70, 74, 77], k);
const Eb_MAJ = (k: ChordDef['enemyKind'] = 'spiny') => makeChord('E♭', 'メジャー', [63, 67, 70], k);
const Ab_MAJ = (k: ChordDef['enemyKind'] = 'spiny') => makeChord('A♭', 'メジャー', [68, 72, 75], k);

const Am = (k: ChordDef['enemyKind'] = 'goomba') => makeChord('Am', 'マイナー', [69, 72, 76], k);
const Dm = (k: ChordDef['enemyKind'] = 'goomba') => makeChord('Dm', 'マイナー', [62, 65, 69], k);
const Em = (k: ChordDef['enemyKind'] = 'goomba') => makeChord('Em', 'マイナー', [64, 67, 71], k);
const Bm = (k: ChordDef['enemyKind'] = 'koopa') => makeChord('Bm', 'マイナー', [71, 74, 78], k);
const Cm = (k: ChordDef['enemyKind'] = 'koopa') => makeChord('Cm', 'マイナー', [60, 63, 67], k);
const Fm = (k: ChordDef['enemyKind'] = 'koopa') => makeChord('Fm', 'マイナー', [65, 68, 72], k);
const Gm = (k: ChordDef['enemyKind'] = 'koopa') => makeChord('Gm', 'マイナー', [67, 70, 74], k);
const Fsm = (k: ChordDef['enemyKind'] = 'spiny') => makeChord('F#m', 'マイナー', [66, 69, 73], k);
const Csm = (k: ChordDef['enemyKind'] = 'spiny') => makeChord('C#m', 'マイナー', [61, 64, 68], k);

const G7 = (k: ChordDef['enemyKind'] = 'koopa') => makeChord('G7', 'セブンス', [67, 71, 74, 77], k);
const C7 = (k: ChordDef['enemyKind'] = 'koopa') => makeChord('C7', 'セブンス', [60, 64, 67, 70], k);
const D7 = (k: ChordDef['enemyKind'] = 'koopa') => makeChord('D7', 'セブンス', [62, 66, 69, 72], k);
const E7 = (k: ChordDef['enemyKind'] = 'spiny') => makeChord('E7', 'セブンス', [64, 68, 71, 74], k);
const A7 = (k: ChordDef['enemyKind'] = 'spiny') => makeChord('A7', 'セブンス', [69, 73, 76, 79], k);

const CM7 = (k: ChordDef['enemyKind'] = 'koopa') => makeChord('CM7', 'メジャー7th', [60, 64, 67, 71], k);
const FM7 = (k: ChordDef['enemyKind'] = 'koopa') => makeChord('FM7', 'メジャー7th', [65, 69, 72, 76], k);
const Am7 = (k: ChordDef['enemyKind'] = 'koopa') => makeChord('Am7', 'マイナー7th', [69, 72, 76, 79], k);
const Dm7 = (k: ChordDef['enemyKind'] = 'koopa') => makeChord('Dm7', 'マイナー7th', [62, 65, 69, 72], k);
const Em7 = (k: ChordDef['enemyKind'] = 'koopa') => makeChord('Em7', 'マイナー7th', [64, 67, 71, 74], k);

const Csus4 = (k: ChordDef['enemyKind'] = 'spiny') => makeChord('Csus4', 'サスフォー', [60, 65, 67], k);
const Gsus4 = (k: ChordDef['enemyKind'] = 'spiny') => makeChord('Gsus4', 'サスフォー', [67, 72, 74], k);
const Bm7b5 = (k: ChordDef['enemyKind'] = 'spiny') => makeChord('Bm7♭5', 'ハーフディミニッシュ', [71, 74, 77, 81], k);

export const MARIO_STAGES: StageConfig[] = [
  // ==================== WORLD 1 (1-1 〜 1-5): メジャー＆マイナー基本（ガイド表示ON） ====================
  {
    world: 1,
    indexInWorld: 1,
    code: '1-1',
    title: 'みどりの草原',
    subtitle: '白鍵メジャー入門 (C・F・G)',
    defaultGuide: 'full',
    isBoss: false,
    totalEnemies: 9,
    speedPx: 66,
    spawnMs: 2800,
    skyTop: '#5c94fc',
    skyBottom: '#93c5fd',
    groundColor: '#c84c0c',
    brickStroke: '#451a03',
    chords: [C_MAJ('goomba'), F_MAJ('goomba'), G_MAJ('goomba')],
  },
  {
    world: 1,
    indexInWorld: 2,
    code: '1-2',
    title: 'ちかの洞窟',
    subtitle: '白鍵マイナー入門 (Am・Dm・Em)',
    defaultGuide: 'full',
    isBoss: false,
    totalEnemies: 9,
    speedPx: 70,
    spawnMs: 2700,
    skyTop: '#020617',
    skyBottom: '#0f172a',
    groundColor: '#1d4ed8',
    brickStroke: '#1e3a8a',
    chords: [Am('koopa'), Dm('goomba'), Em('koopa')],
  },
  {
    world: 1,
    indexInWorld: 3,
    code: '1-3',
    title: 'おおぞら雲ステージ',
    subtitle: '白鍵メジャー＆マイナー6種',
    defaultGuide: 'full',
    isBoss: false,
    totalEnemies: 10,
    speedPx: 76,
    spawnMs: 2550,
    skyTop: '#38bdf8',
    skyBottom: '#e0f2fe',
    groundColor: '#f59e0b',
    brickStroke: '#92400e',
    chords: [
      C_MAJ('goomba'),
      F_MAJ('goomba'),
      G_MAJ('koopa'),
      Am('koopa'),
      Dm('goomba'),
      Em('koopa'),
    ],
  },
  {
    world: 1,
    indexInWorld: 4,
    code: '1-4',
    title: '夕焼けのとりで',
    subtitle: '黒鍵入りメジャー (D・E・A・B♭)',
    defaultGuide: 'full',
    isBoss: false,
    totalEnemies: 10,
    speedPx: 76,
    spawnMs: 2600,
    skyTop: '#7c2d12',
    skyBottom: '#fb923c',
    groundColor: '#57534e',
    brickStroke: '#1c1917',
    chords: [D_MAJ('koopa'), E_MAJ('koopa'), A_MAJ('spiny'), Bb_MAJ('koopa')],
  },
  {
    world: 1,
    indexInWorld: 5,
    code: '1-5',
    title: 'クッパの城',
    subtitle: 'ボス：基本メジャー＆マイナー総復習',
    defaultGuide: 'full',
    isBoss: true,
    totalEnemies: 10,
    speedPx: 66,
    spawnMs: 2750,
    skyTop: '#18181b',
    skyBottom: '#450a0a',
    groundColor: '#78350f',
    brickStroke: '#292524',
    chords: [
      C_MAJ('fireball'),
      G_MAJ('fireball'),
      Am('fireball'),
      F_MAJ('fireball'),
      Dm('fireball'),
      Em('fireball'),
      D_MAJ('fireball'),
      A_MAJ('fireball'),
    ],
  },

  // ==================== WORLD 2 (2-1 〜 2-5): 黒鍵マイナー＆セブンス攻略 ====================
  {
    world: 2,
    indexInWorld: 1,
    code: '2-1',
    title: 'さばくの遺跡',
    subtitle: '黒鍵メジャー攻略・構成音のみ (鍵盤発光なし)',
    defaultGuide: 'notes',
    isBoss: false,
    totalEnemies: 10,
    speedPx: 84,
    spawnMs: 2450,
    skyTop: '#d97706',
    skyBottom: '#fde68a',
    groundColor: '#b45309',
    brickStroke: '#78350f',
    chords: [
      D_MAJ('koopa'),
      E_MAJ('koopa'),
      A_MAJ('koopa'),
      B_MAJ('spiny'),
      Bb_MAJ('koopa'),
      Eb_MAJ('spiny'),
      Ab_MAJ('spiny'),
    ],
  },
  {
    world: 2,
    indexInWorld: 2,
    code: '2-2',
    title: '氷の洞窟',
    subtitle: '黒鍵マイナー攻略・構成音のみ (鍵盤発光なし)',
    defaultGuide: 'notes',
    isBoss: false,
    totalEnemies: 10,
    speedPx: 84,
    spawnMs: 2450,
    skyTop: '#0c4a6e',
    skyBottom: '#38bdf8',
    groundColor: '#0284c7',
    brickStroke: '#075985',
    chords: [
      Bm('koopa'),
      Cm('koopa'),
      Fm('koopa'),
      Gm('koopa'),
      Fsm('spiny'),
      Csm('spiny'),
    ],
  },
  {
    world: 2,
    indexInWorld: 3,
    code: '2-3',
    title: '雲の上の宮殿',
    subtitle: 'セブンス入門・構成音のみ (G7・C7・D7・E7・A7)',
    defaultGuide: 'notes',
    isBoss: false,
    totalEnemies: 10,
    speedPx: 78,
    spawnMs: 2600,
    skyTop: '#6366f1',
    skyBottom: '#c7d2fe',
    groundColor: '#f59e0b',
    brickStroke: '#b45309',
    chords: [G7('koopa'), C7('koopa'), D7('koopa'), E7('spiny'), A7('spiny')],
  },
  {
    world: 2,
    indexInWorld: 4,
    code: '2-4',
    title: '溶岩の谷',
    subtitle: 'M7 & m7 コード・構成音のみ (鍵盤発光なし)',
    defaultGuide: 'notes',
    isBoss: false,
    totalEnemies: 10,
    speedPx: 80,
    spawnMs: 2550,
    skyTop: '#450a0a',
    skyBottom: '#ea580c',
    groundColor: '#44403c',
    brickStroke: '#1c1917',
    chords: [CM7('koopa'), FM7('koopa'), Am7('koopa'), Dm7('koopa'), Em7('koopa')],
  },
  {
    world: 2,
    indexInWorld: 5,
    code: '2-5',
    title: 'クッパJr.の要塞',
    subtitle: 'ボス：ガイドOFF挑戦！M/m/7th決戦',
    defaultGuide: 'none',
    isBoss: true,
    totalEnemies: 10,
    speedPx: 74,
    spawnMs: 2600,
    skyTop: '#1e1b4b',
    skyBottom: '#7f1d1d',
    groundColor: '#581c87',
    brickStroke: '#3b0764',
    chords: [
      C_MAJ('fireball'),
      G7('fireball'),
      Am('fireball'),
      F_MAJ('fireball'),
      Dm('fireball'),
      Em('fireball'),
      D_MAJ('fireball'),
      Bm('fireball'),
      Fm('fireball'),
      C7('fireball'),
    ],
  },

  // ==================== WORLD 3 (3-1 〜 3-5): ガイドOFF・コード名だけで即弾き！ ====================
  {
    world: 3,
    indexInWorld: 1,
    code: '3-1',
    title: '星降る嵐の海',
    subtitle: 'ガイドOFF！王道コード進行高速',
    defaultGuide: 'none',
    isBoss: false,
    totalEnemies: 12,
    speedPx: 98,
    spawnMs: 2150,
    skyTop: '#020617',
    skyBottom: '#1e3a8a',
    groundColor: '#0f766e',
    brickStroke: '#134e4a',
    chords: [
      C_MAJ('goomba'),
      G_MAJ('koopa'),
      Am('koopa'),
      F_MAJ('goomba'),
      Dm('koopa'),
      Em('koopa'),
      G7('spiny'),
    ],
  },
  {
    world: 3,
    indexInWorld: 2,
    code: '3-2',
    title: '闇の迷宮',
    subtitle: 'ガイドOFF！黒鍵メジャー＆マイナー乱舞',
    defaultGuide: 'none',
    isBoss: false,
    totalEnemies: 12,
    speedPx: 94,
    spawnMs: 2250,
    skyTop: '#09090b',
    skyBottom: '#3b0764',
    groundColor: '#3f3f46',
    brickStroke: '#18181b',
    chords: [
      D_MAJ('koopa'),
      E_MAJ('koopa'),
      A_MAJ('koopa'),
      Bb_MAJ('spiny'),
      Eb_MAJ('spiny'),
      Bm('koopa'),
      Cm('koopa'),
      Fm('spiny'),
      Gm('koopa'),
      Fsm('spiny'),
    ],
  },
  {
    world: 3,
    indexInWorld: 3,
    code: '3-3',
    title: '天空の城',
    subtitle: 'ガイドOFF！7th・sus4・黒鍵ミックス',
    defaultGuide: 'none',
    isBoss: false,
    totalEnemies: 12,
    speedPx: 92,
    spawnMs: 2300,
    skyTop: '#1d4ed8',
    skyBottom: '#93c5fd',
    groundColor: '#ca8a04',
    brickStroke: '#713f12',
    chords: [
      C7('koopa'),
      G7('koopa'),
      D7('spiny'),
      E7('spiny'),
      Csus4('spiny'),
      Gsus4('spiny'),
      Fm('koopa'),
      Bb_MAJ('koopa'),
    ],
  },
  {
    world: 3,
    indexInWorld: 4,
    code: '3-4',
    title: '魔王の回廊',
    subtitle: 'ガイドOFF！J-POPおしゃれ4和音',
    defaultGuide: 'none',
    isBoss: false,
    totalEnemies: 12,
    speedPx: 90,
    spawnMs: 2350,
    skyTop: '#312e81',
    skyBottom: '#881337',
    groundColor: '#27272a',
    brickStroke: '#09090b',
    chords: [
      CM7('koopa'),
      FM7('koopa'),
      Em7('koopa'),
      Am7('koopa'),
      Dm7('koopa'),
      G7('spiny'),
      E7('spiny'),
      Bm7b5('spiny'),
    ],
  },
  {
    world: 3,
    indexInWorld: 5,
    code: '3-5',
    title: '大魔王クッパの玉座',
    subtitle: '最終ボス：全コード総力戦 (HP12)',
    defaultGuide: 'none',
    isBoss: true,
    totalEnemies: 12,
    speedPx: 86,
    spawnMs: 2450,
    skyTop: '#000000',
    skyBottom: '#7f1d1d',
    groundColor: '#450a0a',
    brickStroke: '#09090b',
    chords: [
      C_MAJ('fireball'),
      G_MAJ('fireball'),
      Am('fireball'),
      F_MAJ('fireball'),
      D_MAJ('fireball'),
      E7('fireball'),
      Bm('fireball'),
      Fm('fireball'),
      Bb_MAJ('fireball'),
      G7('fireball'),
      CM7('fireball'),
      Am7('fireball'),
      Dm7('fireball'),
      Gsus4('fireball'),
    ],
  },
];

export function getWorldStages(world: 1 | 2 | 3): StageConfig[] {
  return MARIO_STAGES.filter((s) => s.world === world);
}
