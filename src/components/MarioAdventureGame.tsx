import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Heart, Play, RotateCcw, Trophy, X } from 'lucide-react';
import { getSharedAudioContext } from '../lib/grandPiano';

interface MarioAdventureGameProps {
  bleConnected: boolean;
  clearedStage: number; // 0..5
  subscribeNoteOn: (listener: (note: number, velocity: number) => void) => () => void;
  onClearStage: (stageNum: number) => void;
  onSwitchToCoinJump: () => void;
  onClose: () => void;
}

interface TargetKey {
  id: string; // e.g. 'R:0' or 'L:0' (hand:pitchClass)
  hand: 'R' | 'L';
  pc: number; // 0=C, 2=D, 4=E, 5=F, 7=G, 9=A, 11=B
  label: string;
}

interface WavePattern {
  label: string;
  keys: TargetKey[];
  enemyKind: 'goomba' | 'koopa' | 'spiny' | 'fireball';
}

interface StageConfig {
  num: number;
  code: string;
  title: string;
  subtitle: string;
  isTwoHand: boolean;
  isBoss: boolean;
  totalEnemies: number;
  speedPx: number;
  spawnMs: number;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  brickStroke: string;
  patterns: WavePattern[];
}

const RK = (pc: number, label: string): TargetKey => ({ id: `R:${pc}`, hand: 'R', pc, label });
const LK = (pc: number, label: string): TargetKey => ({ id: `L:${pc}`, hand: 'L', pc, label });

const STAGES: StageConfig[] = [
  {
    num: 1,
    code: '1-1',
    title: 'みどりの草原',
    subtitle: '単音・ゆっくり（1オクターブ）',
    isTwoHand: false,
    isBoss: false,
    totalEnemies: 10,
    speedPx: 88,
    spawnMs: 2150,
    skyTop: '#5c94fc',
    skyBottom: '#93c5fd',
    groundColor: '#c84c0c',
    brickStroke: '#451a03',
    patterns: [
      { label: 'ド', keys: [RK(0, 'ド')], enemyKind: 'goomba' },
      { label: 'レ', keys: [RK(2, 'レ')], enemyKind: 'goomba' },
      { label: 'ミ', keys: [RK(4, 'ミ')], enemyKind: 'goomba' },
      { label: 'ファ', keys: [RK(5, 'ファ')], enemyKind: 'goomba' },
      { label: 'ソ', keys: [RK(7, 'ソ')], enemyKind: 'goomba' },
      { label: 'ラ', keys: [RK(9, 'ラ')], enemyKind: 'goomba' },
      { label: 'シ', keys: [RK(11, 'シ')], enemyKind: 'goomba' },
    ],
  },
  {
    num: 2,
    code: '2-1',
    title: 'ちかの洞窟',
    subtitle: '単音・リズム加速',
    isTwoHand: false,
    isBoss: false,
    totalEnemies: 14,
    speedPx: 122,
    spawnMs: 1650,
    skyTop: '#020617',
    skyBottom: '#0f172a',
    groundColor: '#1d4ed8',
    brickStroke: '#1e3a8a',
    patterns: [
      { label: 'ド', keys: [RK(0, 'ド')], enemyKind: 'koopa' },
      { label: 'ミ', keys: [RK(4, 'ミ')], enemyKind: 'goomba' },
      { label: 'ソ', keys: [RK(7, 'ソ')], enemyKind: 'koopa' },
      { label: 'レ', keys: [RK(2, 'レ')], enemyKind: 'goomba' },
      { label: 'ファ', keys: [RK(5, 'ファ')], enemyKind: 'koopa' },
      { label: 'ラ', keys: [RK(9, 'ラ')], enemyKind: 'goomba' },
      { label: 'シ', keys: [RK(11, 'シ')], enemyKind: 'koopa' },
    ],
  },
  {
    num: 3,
    code: '3-1',
    title: 'おおぞら雲ステージ',
    subtitle: '2音和音（同時押し）',
    isTwoHand: false,
    isBoss: false,
    totalEnemies: 12,
    speedPx: 98,
    spawnMs: 2250,
    skyTop: '#38bdf8',
    skyBottom: '#e0f2fe',
    groundColor: '#f59e0b',
    brickStroke: '#92400e',
    patterns: [
      { label: 'ド+ミ', keys: [RK(0, 'ド'), RK(4, 'ミ')], enemyKind: 'koopa' },
      { label: 'レ+ファ', keys: [RK(2, 'レ'), RK(5, 'ファ')], enemyKind: 'koopa' },
      { label: 'ミ+ソ', keys: [RK(4, 'ミ'), RK(7, 'ソ')], enemyKind: 'koopa' },
      { label: 'ファ+ラ', keys: [RK(5, 'ファ'), RK(9, 'ラ')], enemyKind: 'koopa' },
      { label: 'ソ+シ', keys: [RK(7, 'ソ'), RK(11, 'シ')], enemyKind: 'koopa' },
      { label: 'ド+ソ', keys: [RK(0, 'ド'), RK(7, 'ソ')], enemyKind: 'koopa' },
    ],
  },
  {
    num: 4,
    code: '4-1',
    title: '夕焼けのとりで',
    subtitle: '3音和音（C / F / G / Am）',
    isTwoHand: false,
    isBoss: false,
    totalEnemies: 12,
    speedPx: 96,
    spawnMs: 2400,
    skyTop: '#7c2d12',
    skyBottom: '#fb923c',
    groundColor: '#57534e',
    brickStroke: '#1c1917',
    patterns: [
      { label: 'C (ドミソ)', keys: [RK(0, 'ド'), RK(4, 'ミ'), RK(7, 'ソ')], enemyKind: 'spiny' },
      { label: 'F (ドファラ)', keys: [RK(0, 'ド'), RK(5, 'ファ'), RK(9, 'ラ')], enemyKind: 'spiny' },
      { label: 'G (レソシ)', keys: [RK(2, 'レ'), RK(7, 'ソ'), RK(11, 'シ')], enemyKind: 'spiny' },
      { label: 'Am (ドミラ)', keys: [RK(0, 'ド'), RK(4, 'ミ'), RK(9, 'ラ')], enemyKind: 'spiny' },
    ],
  },
  {
    num: 5,
    code: '5-4',
    title: 'クッパ城・最終決戦！',
    subtitle: '両手バトル（左手1音＋右手1音）',
    isTwoHand: true,
    isBoss: true,
    totalEnemies: 8, // Bowser 8 HP
    speedPx: 58,
    spawnMs: 3100,
    skyTop: '#09090b',
    skyBottom: '#450a0a',
    groundColor: '#44403c',
    brickStroke: '#1c1917',
    patterns: [
      { label: '左ド + 右ミ', keys: [LK(0, '左ド'), RK(4, '右ミ')], enemyKind: 'fireball' },
      { label: '左ファ + 右ラ', keys: [LK(5, '左ファ'), RK(9, '右ラ')], enemyKind: 'fireball' },
      { label: '左ソ + 右シ', keys: [LK(7, '左ソ'), RK(11, '右シ')], enemyKind: 'fireball' },
      { label: '左ド + 右ソ', keys: [LK(0, '左ド'), RK(7, '右ソ')], enemyKind: 'fireball' },
      { label: '左レ + 右ファ', keys: [LK(2, '左レ'), RK(5, '右ファ')], enemyKind: 'fireball' },
      { label: '左ソ + 右レ', keys: [LK(7, '左ソ'), RK(2, '右レ')], enemyKind: 'fireball' },
      { label: '左ファ + 右ド', keys: [LK(5, '左ファ'), RK(0, '右ド')], enemyKind: 'fireball' },
      { label: '左ド + 右ドミ', keys: [LK(0, '左ド'), RK(0, '右ド'), RK(4, '右ミ')], enemyKind: 'fireball' },
    ],
  },
];

// 8-bit Chiptune SFX
function play8BitTone(midi: number, dur = 0.14): void {
  const ctx = getSharedAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const freq = 440 * Math.pow(2, (midi - 69) / 12);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(freq, now);
  g.gain.setValueAtTime(0.1, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function play8BitEvent(kind: 'stomp' | 'fire' | 'hurt' | 'clear' | 'victory'): void {
  const ctx = getSharedAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const sq = (f: number, t: number, d: number, gain = 0.13, endF?: number) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(f, now + t);
    if (endF) o.frequency.exponentialRampToValueAtTime(endF, now + t + d);
    g.gain.setValueAtTime(gain, now + t);
    g.gain.exponentialRampToValueAtTime(0.001, now + t + d);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(now + t);
    o.stop(now + t + d + 0.02);
  };

  if (kind === 'stomp') {
    sq(280, 0, 0.07, 0.14, 640);
    sq(987.77, 0.06, 0.06, 0.11);
    sq(1318.5, 0.11, 0.18, 0.11);
  } else if (kind === 'fire') {
    sq(780, 0, 0.12, 0.14, 240);
    sq(520, 0.09, 0.14, 0.14, 140);
  } else if (kind === 'hurt') {
    sq(220, 0, 0.1, 0.15, 110);
    sq(150, 0.1, 0.16, 0.15, 70);
  } else if (kind === 'clear') {
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) =>
      sq(f, i * 0.09, i === 5 ? 0.4 : 0.1, 0.13)
    );
  } else if (kind === 'victory') {
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093].forEach((f, i) =>
      sq(f, i * 0.09, i === 6 ? 0.55 : 0.11, 0.14)
    );
  }
}

// Pixel Art Palettes & Sprites
const PAL: Record<string, string> = {
  R: '#e52521',
  S: '#fbd0a0',
  H: '#6b3e11',
  B: '#1d4ed8',
  Y: '#facc15',
  G: '#16a34a',
  D: '#14532d',
  W: '#ffffff',
  K: '#18181b',
  O: '#f97316',
};

const MARIO_RUN = [
  '...RRRRR....',
  '..RRRRRRRRR.',
  '..HHHSSHS...',
  '.HSHSSSHSS..',
  '.HSHHSSSHSS.',
  '.HHSSSSHHHH.',
  '...SSSSSS...',
  '..RRBRRR....',
  '.RRRBRRBRR..',
  'RRRRBBBBBRR.',
  'SS.BYBBYB.SS',
  'SSSBBBBBBSSS',
  '..BBBBBBBB..',
  '..BBB..BBB..',
  '.HHH....HHH.',
  'HHHH....HHHH',
];

const MARIO_JUMP = [
  '.........SSS',
  '...RRRRR.SSS',
  '..RRRRRRRRR.',
  '..HHHSSHS...',
  '.HSHSSSHSS..',
  '.HSHHSSSHSS.',
  '.HHSSSSHHHH.',
  '...SSSSSS...',
  '.RRRBRRBRRR.',
  'SS.RBBBBBR..',
  'SS.BYBBYB...',
  '...BBBBBB...',
  '..BBBBBBBB..',
  '.BBB....BBB.',
  'HHH......HHH',
  '............',
];

const GOOMBA_SPRITE = [
  '....HHHH....',
  '...HHHHHH...',
  '..HHHHHHHH..',
  '.HHKHHHHKHH.',
  'HHHKWHHKWHHH',
  'HHHHKHHKHHHH',
  'HHHHHHHHHHHH',
  '..SSSSSSSS..',
  '...SSSSSS...',
  '..KKK..KKK..',
  '.KKKK..KKKK.',
];

const KOOPA_SPRITE = [
  '....GGG.....',
  '...GWWGG....',
  '...GWKGG....',
  '....GGGG....',
  '..DDGGGGGG..',
  '.DGGGGGGGGD.',
  '.DGWGGGGWGD.',
  '.DGGGGGGGGD.',
  '..YYYYYYYY..',
  '..YY....YY..',
  '.OOO....OOO.',
];

const SPINY_SPRITE = [
  '..W..WW..W..',
  '.WRWWRRWRW..',
  '.RRRRRRRRR..',
  'WRRRRRRRRRW.',
  'RRRRKRRKRRRR',
  'RRRRRRRRRRRR',
  '..YYYYYYYY..',
  '.YYY....YYY.',
];

// Iconic 16x16 Giant Pixel Bowser!
const BOWSER_SPRITE = [
  '..WW..RRRR..W...',
  '.WGGWRRRRRRWW...',
  '.GGGGGGGGGGD....',
  'GWWGGGGGGGDW....',
  'GKGGGGGGGDGGW...',
  'GGGGYYGGGDGGGW..',
  '.YYYYYYGGDGGGG..',
  '..YYYYYYGDGGGGW.',
  '..YYYYYYGDGGGG..',
  '.GYYYYYYGDGGGW..',
  'GGYYYYYYGDGGG...',
  'GG.YYYYYGDGG....',
  '...YYYYGGD......',
  '..GGG...GGG.....',
  '.GGGG...GGGG....',
  'WWGGW...WWGGW...',
];

function drawPixels(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  x: number,
  y: number,
  px: number
): void {
  for (let r = 0; r < grid.length; r++) {
    const row = grid[r];
    for (let c = 0; c < row.length; c++) {
      const col = PAL[row[c]];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(x + c * px), Math.round(y + r * px), px, px);
    }
  }
}

interface Obstacle {
  id: number;
  x: number;
  y: number;
  label: string;
  keys: TargetKey[];
  hitIds: Set<string>;
  enemyKind: 'goomba' | 'koopa' | 'spiny' | 'fireball';
  defeated: boolean;
  vy: number;
}

interface PlayerFireball {
  x: number;
  y: number;
  vx: number;
}

const CANVAS_W = 400;
const CANVAS_H = 280;
const GROUND_Y = 230;
const MARIO_X = 56;
const HIT_MIN_X = 72;
const HIT_MAX_X = 212;

const SINGLE_OCTAVE_KEYS = [
  { midi: 60, pc: 0, label: 'ド', color: '#ef4444' },
  { midi: 62, pc: 2, label: 'レ', color: '#f97316' },
  { midi: 64, pc: 4, label: 'ミ', color: '#eab308' },
  { midi: 65, pc: 5, label: 'ファ', color: '#22c55e' },
  { midi: 67, pc: 7, label: 'ソ', color: '#06b6d4' },
  { midi: 69, pc: 9, label: 'ラ', color: '#3b82f6' },
  { midi: 71, pc: 11, label: 'シ', color: '#8b5cf6' },
  { midi: 72, pc: 0, label: 'ド', color: '#ec4899' },
];

const LEFT_HAND_KEYS = [
  { midi: 48, pc: 0, label: '左ド' },
  { midi: 50, pc: 2, label: '左レ' },
  { midi: 53, pc: 5, label: '左ファ' },
  { midi: 55, pc: 7, label: '左ソ' },
];

const RIGHT_HAND_KEYS = [
  { midi: 60, pc: 0, label: '右ド' },
  { midi: 62, pc: 2, label: '右レ' },
  { midi: 64, pc: 4, label: '右ミ' },
  { midi: 65, pc: 5, label: '右ファ' },
  { midi: 67, pc: 7, label: '右ソ' },
  { midi: 69, pc: 9, label: '右ラ' },
  { midi: 71, pc: 11, label: '右シ' },
];

export const MarioAdventureGame: React.FC<MarioAdventureGameProps> = ({
  bleConnected,
  clearedStage,
  subscribeNoteOn,
  onClearStage,
  onSwitchToCoinJump,
  onClose,
}) => {
  const [stageNum, setStageNum] = useState<number>(() => Math.min(5, clearedStage + 1));
  const [phase, setPhase] = useState<'select' | 'playing' | 'clear' | 'gameover'>('select');
  const [lives, setLives] = useState(3);
  const [combo, setCombo] = useState(0);
  const [defeatedCount, setDefeatedCount] = useState(0);
  const [activeHintIds, setActiveHintIds] = useState<Set<string>>(new Set());
  const [litKeyId, setLitKeyId] = useState<{ id: string; kind: 'ok' | 'miss' } | null>(null);

  const stage = STAGES[stageNum - 1] || STAGES[0];
  const stageRef = useRef(stage);
  stageRef.current = stage;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const obstaclesRef = useRef<Obstacle[]>([]);
  const fireballsRef = useRef<PlayerFireball[]>([]);
  const spawnedCountRef = useRef(0);
  const defeatedCountRef = useRef(0);
  const nextObsIdRef = useRef(1);
  const lastSpawnMsRef = useRef(0);
  const livesRef = useRef(3);
  const comboRef = useRef(0);
  const marioYRef = useRef(GROUND_Y - 48);
  const marioVyRef = useRef(0);
  const scrollXRef = useRef(0);
  const bowserFlashRef = useRef(0);
  const bowserFallYRef = useRef(0);
  const shakeRef = useRef(0);
  const lastMissMsRef = useRef(0);

  const flashKey = useCallback((id: string, kind: 'ok' | 'miss') => {
    setLitKeyId({ id, kind });
    window.setTimeout(() => setLitKeyId(null), 180);
  }, []);

  const startStage = useCallback((num: number) => {
    setStageNum(num);
    stageRef.current = STAGES[num - 1];
    obstaclesRef.current = [];
    fireballsRef.current = [];
    spawnedCountRef.current = 0;
    defeatedCountRef.current = 0;
    lastSpawnMsRef.current = 0;
    livesRef.current = 3;
    comboRef.current = 0;
    marioYRef.current = GROUND_Y - 48;
    marioVyRef.current = 0;
    bowserFlashRef.current = 0;
    bowserFallYRef.current = 0;
    shakeRef.current = 0;

    setLives(3);
    setCombo(0);
    setDefeatedCount(0);
    setActiveHintIds(new Set());
    phaseRef.current = 'playing';
    setPhase('playing');
    play8BitTone(60, 0.1);
  }, []);

  const handleNoteInput = useCallback(
    (rawMidi: number, forcedHand?: 'R' | 'L') => {
      const st = stageRef.current;
      const pc = ((rawMidi % 12) + 12) % 12;
      const hand: 'R' | 'L' = st.isTwoHand
        ? forcedHand || (rawMidi < 60 ? 'L' : 'R')
        : 'R';
      const keyId = `${hand}:${pc}`;

      if (!bleConnected || forcedHand) {
        play8BitTone(rawMidi, 0.14);
      }

      if (phaseRef.current !== 'playing') {
        flashKey(keyId, 'ok');
        return;
      }

      // Find the front-most active obstacle inside the timing zone (extra generous on Bowser boss)
      const zoneMaxX = st.isBoss ? HIT_MAX_X + 55 : HIT_MAX_X + 20;
      const inZone = obstaclesRef.current
        .filter((o) => !o.defeated && o.x >= HIT_MIN_X - 20 && o.x <= zoneMaxX)
        .sort((a, b) => a.x - b.x);

      const front = inZone[0];
      if (!front) {
        // Mistouch outside timing zone!
        flashKey(keyId, 'miss');
        const now = performance.now();
        if (now - lastMissMsRef.current > 240) {
          lastMissMsRef.current = now;
          comboRef.current = 0;
          livesRef.current -= 1;
          shakeRef.current = 1;
          setCombo(0);
          setLives(Math.max(0, livesRef.current));
          play8BitEvent('hurt');
          if (livesRef.current <= 0) {
            phaseRef.current = 'gameover';
            setPhase('gameover');
          }
        }
        return;
      }

      const needsKey = front.keys.some((k) => k.id === keyId);
      if (!needsKey) {
        // Wrong key pressed!
        flashKey(keyId, 'miss');
        const now = performance.now();
        if (now - lastMissMsRef.current > 240) {
          lastMissMsRef.current = now;
          comboRef.current = 0;
          livesRef.current -= 1;
          shakeRef.current = 1;
          setCombo(0);
          setLives(Math.max(0, livesRef.current));
          play8BitEvent('hurt');
          if (livesRef.current <= 0) {
            phaseRef.current = 'gameover';
            setPhase('gameover');
          }
        }
        return;
      }

      // Correct key hit!
      front.hitIds.add(keyId);
      flashKey(keyId, 'ok');

      // Check if ALL required keys for this obstacle/chord/two-hand attack are satisfied!
      const allHit = front.keys.every((k) => front.hitIds.has(k.id));
      if (allHit) {
        front.defeated = true;
        front.vy = -260;
        marioVyRef.current = -430;
        comboRef.current += 1;
        defeatedCountRef.current += 1;
        setCombo(comboRef.current);
        setDefeatedCount(defeatedCountRef.current);

        if (st.isBoss) {
          fireballsRef.current.push({ x: MARIO_X + 36, y: GROUND_Y - 34, vx: 420 });
          bowserFlashRef.current = 1;
          shakeRef.current = 0.7;
          play8BitEvent('fire');
        } else {
          play8BitEvent('stomp');
        }

        // Check stage clear!
        if (defeatedCountRef.current >= st.totalEnemies) {
          phaseRef.current = 'clear';
          setPhase('clear');
          play8BitEvent(st.isBoss ? 'victory' : 'clear');
          onClearStage(st.num);
        }
      }
    },
    [bleConnected, flashKey, onClearStage]
  );

  useEffect(() => {
    return subscribeNoteOn((note) => {
      handleNoteInput(note);
    });
  }, [handleNoteInput, subscribeNoteOn]);

  // 60fps 8-bit Side-Scrolling Adventure Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const st = stageRef.current;

      if (phaseRef.current === 'playing') {
        scrollXRef.current = (scrollXRef.current + st.speedPx * 0.6 * dt) % 400;

        // Spawn obstacles up to totalEnemies (plus extra if any missed earlier)
        const activeAlive = obstaclesRef.current.filter((o) => !o.defeated).length;
        const stillNeeded = st.totalEnemies - defeatedCountRef.current - activeAlive;
        if (stillNeeded > 0 && now - lastSpawnMsRef.current >= st.spawnMs) {
          lastSpawnMsRef.current = now;
          const pat = st.patterns[spawnedCountRef.current % st.patterns.length];
          spawnedCountRef.current += 1;
          obstaclesRef.current.push({
            id: nextObsIdRef.current++,
            x: st.isBoss ? CANVAS_W - 95 : CANVAS_W + 24,
            y: pat.enemyKind === 'fireball' ? GROUND_Y - 36 : GROUND_Y - 30,
            label: pat.label,
            keys: pat.keys,
            hitIds: new Set(),
            enemyKind: pat.enemyKind,
            defeated: false,
            vy: 0,
          });
        }

        const nextObs: Obstacle[] = [];
        for (const o of obstaclesRef.current) {
          if (o.defeated) {
            o.y += o.vy * dt;
            o.vy += 880 * dt;
            o.x += 90 * dt;
            if (o.y < CANVAS_H + 40) nextObs.push(o);
          } else {
            o.x -= st.speedPx * dt;
            if (o.x < MARIO_X + 12) {
              // Hit Mario!
              comboRef.current = 0;
              livesRef.current -= 1;
              shakeRef.current = 1;
              setCombo(0);
              setLives(Math.max(0, livesRef.current));
              play8BitEvent('hurt');
              if (livesRef.current <= 0) {
                phaseRef.current = 'gameover';
                setPhase('gameover');
              }
            } else {
              nextObs.push(o);
            }
          }
        }
        obstaclesRef.current = nextObs;

        // Update keyboard hint glow for front-most obstacle in/near zone
        const front = obstaclesRef.current
          .filter((o) => !o.defeated && o.x <= HIT_MAX_X + 40)
          .sort((a, b) => a.x - b.x)[0];
        const hint = new Set<string>();
        if (front) {
          for (const k of front.keys) {
            if (!front.hitIds.has(k.id)) hint.add(k.id);
          }
        }
        setActiveHintIds(hint);
      }

      // Bowser fall into lava animation on Stage 5 clear!
      if (phaseRef.current === 'clear' && st.isBoss) {
        bowserFallYRef.current = Math.min(120, bowserFallYRef.current + 140 * dt);
      }

      // Mario jump gravity
      if (marioYRef.current < GROUND_Y - 48 || marioVyRef.current !== 0) {
        marioYRef.current += marioVyRef.current * dt;
        marioVyRef.current += 1550 * dt;
        if (marioYRef.current >= GROUND_Y - 48) {
          marioYRef.current = GROUND_Y - 48;
          marioVyRef.current = 0;
        }
      }

      // Player fireballs flying into Bowser
      fireballsRef.current = fireballsRef.current
        .map((f) => ({ ...f, x: f.x + f.vx * dt }))
        .filter((f) => f.x < CANVAS_W - 72);

      if (bowserFlashRef.current > 0) bowserFlashRef.current = Math.max(0, bowserFlashRef.current - dt * 4);
      if (shakeRef.current > 0) shakeRef.current = Math.max(0, shakeRef.current - dt * 5);

      // Render 8-bit Stage
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.save();
        if (shakeRef.current > 0) {
          ctx.translate((Math.random() - 0.5) * 7 * shakeRef.current, 0);
        }

        const bg = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
        bg.addColorStop(0, st.skyTop);
        bg.addColorStop(1, st.skyBottom);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Background scenery
        const sx = scrollXRef.current;
        if (st.isBoss) {
          // Bubbling lava at bottom of castle!
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(0, GROUND_Y + 12, CANVAS_W, CANVAS_H - GROUND_Y);
          ctx.fillStyle = '#facc15';
          for (let lx = 0; lx < CANVAS_W; lx += 24) {
            const wave = Math.sin(now / 180 + lx) * 3;
            ctx.fillRect(lx, GROUND_Y + 12 + wave, 14, 5);
          }
          // Bridge (collapses on clear!)
          if (phaseRef.current !== 'clear') {
            ctx.fillStyle = '#92400e';
            ctx.fillRect(0, GROUND_Y, CANVAS_W - 24, 12);
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 2;
            ctx.strokeRect(0, GROUND_Y, CANVAS_W - 24, 12);
          } else {
            ctx.fillStyle = '#92400e';
            ctx.fillRect(0, GROUND_Y, 130, 12);
          }
          // Glowing Axe behind Bowser!
          ctx.fillStyle = '#facc15';
          ctx.fillRect(CANVAS_W - 22, GROUND_Y - 26, 12, 10);
          ctx.fillStyle = '#e5e7eb';
          ctx.fillRect(CANVAS_W - 18, GROUND_Y - 16, 4, 16);
        } else {
          // Clouds on sky stages
          if (st.num === 1 || st.num === 3) {
            ctx.fillStyle = 'rgba(255,255,255,0.88)';
            const cx1 = (((80 - sx * 0.4) % 440) + 440) % 440 - 40;
            ctx.fillRect(cx1, 36, 44, 14);
            ctx.fillRect(cx1 + 8, 26, 28, 12);
          }
          // Brick ground
          ctx.fillStyle = st.groundColor;
          ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
          ctx.strokeStyle = st.brickStroke;
          ctx.lineWidth = 2;
          const off = -(sx % 28);
          for (let bx = off; bx < CANVAS_W + 28; bx += 28) {
            ctx.strokeRect(bx, GROUND_Y, 28, 24);
            ctx.strokeRect(bx - 14, GROUND_Y + 24, 28, 26);
          }
        }

        // Action Timing Zone highlight
        ctx.fillStyle = 'rgba(52, 211, 153, 0.14)';
        ctx.fillRect(HIT_MIN_X, 54, HIT_MAX_X - HIT_MIN_X, GROUND_Y - 54);
        ctx.save();
        ctx.strokeStyle = '#34d399';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 2;
        ctx.strokeRect(HIT_MIN_X, 54, HIT_MAX_X - HIT_MIN_X, GROUND_Y - 54);
        ctx.restore();

        // Draw Giant Bowser on Stage 5!
        if (st.isBoss) {
          const bx = CANVAS_W - 92;
          const by = GROUND_Y - 64 + bowserFallYRef.current + Math.sin(now / 200) * 3;
          ctx.save();
          if (bowserFlashRef.current > 0.3) {
            ctx.globalAlpha = 0.5;
          }
          drawPixels(ctx, BOWSER_SPRITE, bx, by, 4);
          ctx.restore();

          // Bowser Boss HP Bar
          const hpRemain = Math.max(0, st.totalEnemies - defeatedCountRef.current);
          ctx.fillStyle = 'rgba(0,0,0,0.75)';
          ctx.fillRect(CANVAS_W - 146, 12, 134, 22);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(CANVAS_W - 142, 16, Math.round((hpRemain / st.totalEnemies) * 126), 14);
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`クッパ HP ${hpRemain}/${st.totalEnemies}`, CANVAS_W - 79, 26);
        } else if (phaseRef.current === 'clear') {
          // Goal Flagpole on clear!
          ctx.fillStyle = '#e5e7eb';
          ctx.fillRect(CANVAS_W - 60, 68, 5, GROUND_Y - 68);
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(CANVAS_W - 57.5, 65, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(CANVAS_W - 92, 74, 32, 22);
        }

        // Draw Player Fireballs
        for (const fb of fireballsRef.current) {
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(fb.x, fb.y, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(fb.x, fb.y, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw Obstacles + Target Note / Chord Bubbles
        for (const o of obstaclesRef.current) {
          const inHit = !o.defeated && o.x >= HIT_MIN_X && o.x <= HIT_MAX_X;
          if (o.enemyKind === 'fireball') {
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.arc(o.x + 14, o.y + 12, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(o.x + 10, o.y + 12, 7, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const spr =
              o.enemyKind === 'goomba'
                ? GOOMBA_SPRITE
                : o.enemyKind === 'koopa'
                  ? KOOPA_SPRITE
                  : SPINY_SPRITE;
            drawPixels(ctx, spr, o.x, o.y, 2.7);
          }

          if (!o.defeated) {
            // Crisp pill showing required note(s) with green checkmarks as each key is hit
            const parts = o.keys.map((k) => (o.hitIds.has(k.id) ? `✓` : k.label));
            const text = parts.join(' + ');
            ctx.font = '900 11px sans-serif';
            const tw = Math.max(38, ctx.measureText(text).width + 14);
            const bx = o.x + 16 - tw / 2;
            const by = o.y - 30;
            ctx.fillStyle = inHit ? '#fef08a' : 'rgba(15,23,42,0.88)';
            ctx.fillRect(bx, by, tw, 22);
            ctx.strokeStyle = inHit ? '#10b981' : '#f59e0b';
            ctx.lineWidth = 2;
            ctx.strokeRect(bx, by, tw, 22);
            ctx.fillStyle = inHit ? '#0f172a' : '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, o.x + 16, by + 11);
          }
        }

        // Draw Mario!
        const mSprite = marioYRef.current < GROUND_Y - 50 ? MARIO_JUMP : MARIO_RUN;
        drawPixels(ctx, mSprite, MARIO_X, marioYRef.current, 3);

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-sm flex items-center justify-center p-2.5">
      <div className="w-full max-w-md rounded-3xl bg-amber-50 border-2 border-amber-400 shadow-2xl overflow-hidden flex flex-col max-h-[95dvh]">
        {/* Header with Mode Switcher */}
        <div className="px-3.5 py-2.5 bg-gradient-to-r from-rose-600 via-red-600 to-amber-500 text-white flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black leading-tight">
              🏰 マリオ・ピアノ冒険（{stage.code} {stage.title}）
            </h2>
            <div className="text-[10px] text-amber-100">{stage.subtitle}</div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onSwitchToCoinJump}
              className="px-2 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-[10px] font-black"
            >
              🪙 コイン連打へ
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full bg-white/20 hover:bg-white/30"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* HUD */}
        <div className="px-3 py-2 bg-slate-900 text-white flex items-center justify-between text-xs font-extrabold">
          <div className="flex items-center gap-2.5">
            <span className="text-amber-300 tabular-nums">
              {stage.isBoss
                ? `🔥 クッパ攻撃 ${defeatedCount}/${stage.totalEnemies}`
                : `🚩 残り ${Math.max(0, stage.totalEnemies - defeatedCount)}体`}
            </span>
            {combo >= 2 && (
              <span className="flex items-center gap-0.5 text-orange-400 tabular-nums">
                <Flame className="w-3.5 h-3.5" />
                {combo}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                className={`w-4 h-4 ${
                  i < lives ? 'text-rose-500 fill-rose-500' : 'text-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* 8-bit Stage Canvas */}
        <div className="relative bg-slate-950">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="w-full h-auto block"
            style={{ imageRendering: 'pixelated' }}
          />

          {/* Stage Select Overlay */}
          {phase === 'select' && (
            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs p-3 flex flex-col justify-between text-white overflow-y-auto">
              <div className="text-center">
                <div className="text-sm font-black text-amber-300">
                  ステージを選ぼう！（単音 → 和音 → クッパ両手決戦）
                </div>
              </div>

              <div className="space-y-1.5 my-2">
                {STAGES.map((s) => {
                  const selected = stageNum === s.num;
                  const isCleared = clearedStage >= s.num;
                  return (
                    <button
                      key={s.num}
                      type="button"
                      onClick={() => setStageNum(s.num)}
                      className={`w-full rounded-xl px-3 py-1.5 border text-left flex items-center justify-between transition-all ${
                        selected
                          ? s.isBoss
                            ? 'bg-gradient-to-r from-rose-600 to-amber-500 border-amber-200 text-white'
                            : 'bg-amber-400 border-amber-200 text-amber-950'
                          : 'bg-slate-800/90 border-slate-700 text-slate-200'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-black">
                          {s.isBoss ? '👑 ' : ''}STAGE {s.code} {s.title}
                        </div>
                        <div className="text-[10px] opacity-85">{s.subtitle}</div>
                      </div>
                      <span className="text-[10px] font-black shrink-0">
                        {isCleared ? '✅ クリア' : '挑戦'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => startStage(stageNum)}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md active:scale-95"
              >
                <Play className="w-4 h-4 fill-current" />
                STAGE {stage.code} をスタート！
              </button>
            </div>
          )}

          {/* Stage Clear Overlay */}
          {phase === 'clear' && (
            <div className="absolute inset-0 bg-slate-950/78 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white space-y-3">
              <div className="text-xl font-black text-amber-300 flex items-center gap-1.5">
                <Trophy className="w-6 h-6 text-amber-400" />
                {stage.isBoss ? '👑 クッパ撃破！完全クリア！！' : `🏁 STAGE ${stage.code} クリア！`}
              </div>
              <p className="text-xs text-slate-200">
                {stage.isBoss
                  ? '両手ピアノの力でクッパをマグマに落としたぞ！おめでとう🎉'
                  : 'ナイス演奏！次のステージへ進もう！'}
              </p>
              <div className="flex gap-2">
                {stage.num < 5 && (
                  <button
                    type="button"
                    onClick={() => startStage(stage.num + 1)}
                    className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-black active:scale-95"
                  >
                    次のSTAGE {STAGES[stage.num].code} へ ▶
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPhase('select')}
                  className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold active:scale-95"
                >
                  ステージ選択
                </button>
              </div>
            </div>
          )}

          {/* Game Over Overlay */}
          {phase === 'gameover' && (
            <div className="absolute inset-0 bg-slate-950/82 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white space-y-3">
              <div className="text-xl font-black text-rose-400">💥 やられちゃった…</div>
              <p className="text-xs text-slate-200">
                緑の枠に敵が入ったタイミングで、光る鍵盤を弾こう！
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => startStage(stage.num)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-black flex items-center gap-1.5 active:scale-95"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  もういちど挑戦
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('select')}
                  className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold active:scale-95"
                >
                  ステージ選択
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Onscreen Keyboard (1-Octave for Stages 1-4 / Left+Right Split for Stage 5 Boss!) */}
        {stage.isTwoHand ? (
          <div className="bg-stone-900 p-1.5 space-y-1 select-none touch-manipulation">
            <div className="grid grid-cols-11 gap-[2px] h-24">
              {LEFT_HAND_KEYS.map((k) => {
                const kid = `L:${k.pc}`;
                const hint = activeHintIds.has(kid);
                const lit = litKeyId?.id === kid ? litKeyId.kind : null;
                return (
                  <button
                    key={kid}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleNoteInput(k.midi, 'L');
                    }}
                    className={`h-full rounded-b-lg flex flex-col items-center justify-end pb-1.5 font-black text-[9px] border-b-4 transition-all ${
                      lit === 'miss'
                        ? 'bg-rose-400 border-rose-600 text-white'
                        : lit === 'ok'
                          ? 'bg-emerald-300 border-emerald-500 text-emerald-950'
                          : hint
                            ? 'bg-sky-300 border-sky-500 text-sky-950 ring-2 ring-sky-400'
                            : 'bg-sky-50 border-sky-200 text-sky-900'
                    }`}
                  >
                    {k.label}
                  </button>
                );
              })}

              {RIGHT_HAND_KEYS.map((k) => {
                const kid = `R:${k.pc}`;
                const hint = activeHintIds.has(kid);
                const lit = litKeyId?.id === kid ? litKeyId.kind : null;
                return (
                  <button
                    key={kid}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleNoteInput(k.midi, 'R');
                    }}
                    className={`h-full rounded-b-lg flex flex-col items-center justify-end pb-1.5 font-black text-[9px] border-b-4 transition-all ${
                      lit === 'miss'
                        ? 'bg-rose-400 border-rose-600 text-white'
                        : lit === 'ok'
                          ? 'bg-emerald-300 border-emerald-500 text-emerald-950'
                          : hint
                            ? 'bg-amber-300 border-amber-500 text-amber-950 ring-2 ring-amber-400'
                            : 'bg-white border-stone-300 text-stone-700'
                    }`}
                  >
                    {k.label}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-between text-[9px] font-bold px-1">
              <span className="text-sky-300">◀ 左手パート（PX-S1100は中央ド未満）</span>
              <span className="text-amber-300">右手パート（中央ド以上） ▶</span>
            </div>
          </div>
        ) : (
          <div className="h-24 bg-stone-800 p-1 select-none touch-manipulation">
            <div className="grid grid-cols-8 gap-[2px] h-full">
              {SINGLE_OCTAVE_KEYS.map((k) => {
                const kid = `R:${k.pc}`;
                const hint = activeHintIds.has(kid);
                const lit = litKeyId?.id === kid ? litKeyId.kind : null;
                return (
                  <button
                    key={k.midi}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleNoteInput(k.midi, 'R');
                    }}
                    className={`h-full rounded-b-xl flex flex-col items-center justify-end pb-2 transition-all font-black text-xs border-b-4 ${
                      lit === 'miss'
                        ? 'bg-rose-400 border-rose-600 text-white scale-95'
                        : lit === 'ok'
                          ? 'bg-emerald-300 border-emerald-500 text-emerald-950 scale-95'
                          : hint
                            ? 'bg-amber-300 border-amber-500 text-amber-950 ring-2 ring-amber-400'
                            : 'bg-white border-stone-300 text-stone-700'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full mb-1"
                      style={{ backgroundColor: k.color }}
                    />
                    <span>{k.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
