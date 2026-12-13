import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Heart, Play, RotateCcw, Trophy, X } from 'lucide-react';
import { MARIO_STAGES, StageConfig, TargetKey } from '../data/marioStages';
import { getSharedAudioContext } from '../lib/grandPiano';

interface MarioAdventureGameProps {
  bleConnected: boolean;
  clearedCodes: string[];
  subscribeNoteOn: (listener: (note: number, velocity: number) => void) => () => void;
  onClearStage: (stageCode: string) => void;
  onSwitchToCoinJump: () => void;
  onClose: () => void;
}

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
const CANVAS_H = 276;
const GROUND_Y = 226;
const MARIO_X = 54;
const HIT_MIN_X = 72;
const HIT_MAX_X = 212;

const SINGLE_WHITE_KEYS = [
  { midi: 60, pc: 0, label: 'ド', color: '#ef4444' },
  { midi: 62, pc: 2, label: 'レ', color: '#f97316' },
  { midi: 64, pc: 4, label: 'ミ', color: '#eab308' },
  { midi: 65, pc: 5, label: 'ファ', color: '#22c55e' },
  { midi: 67, pc: 7, label: 'ソ', color: '#06b6d4' },
  { midi: 69, pc: 9, label: 'ラ', color: '#3b82f6' },
  { midi: 71, pc: 11, label: 'シ', color: '#8b5cf6' },
  { midi: 72, pc: 0, label: 'ド', color: '#ec4899' },
];

const SINGLE_BLACK_KEYS = [
  { midi: 61, pc: 1, label: 'ド#', xRatio: 1 / 8 },
  { midi: 63, pc: 3, label: 'レ#', xRatio: 2 / 8 },
  { midi: 66, pc: 6, label: 'ファ#', xRatio: 4 / 8 },
  { midi: 68, pc: 8, label: 'ソ#', xRatio: 5 / 8 },
  { midi: 70, pc: 10, label: 'シb', xRatio: 6 / 8 },
];

const LEFT_HAND_KEYS = [
  { midi: 48, pc: 0, label: '左ド' },
  { midi: 50, pc: 2, label: '左レ' },
  { midi: 52, pc: 4, label: '左ミ' },
  { midi: 53, pc: 5, label: '左ファ' },
  { midi: 55, pc: 7, label: '左ソ' },
  { midi: 57, pc: 9, label: '左ラ' },
];

const RIGHT_HAND_WHITE = [
  { midi: 60, pc: 0, label: 'ド' },
  { midi: 62, pc: 2, label: 'レ' },
  { midi: 64, pc: 4, label: 'ミ' },
  { midi: 65, pc: 5, label: 'ファ' },
  { midi: 67, pc: 7, label: 'ソ' },
  { midi: 69, pc: 9, label: 'ラ' },
  { midi: 71, pc: 11, label: 'シ' },
];

const RIGHT_HAND_BLACK = [
  { midi: 61, pc: 1, label: 'ド#', afterIdx: 0 },
  { midi: 63, pc: 3, label: 'レ#', afterIdx: 1 },
  { midi: 66, pc: 6, label: 'ファ#', afterIdx: 3 },
  { midi: 68, pc: 8, label: 'ソ#', afterIdx: 4 },
  { midi: 70, pc: 10, label: 'シb', afterIdx: 5 },
];

export const MarioAdventureGame: React.FC<MarioAdventureGameProps> = ({
  bleConnected,
  clearedCodes,
  subscribeNoteOn,
  onClearStage,
  onSwitchToCoinJump,
  onClose,
}) => {
  const [selectedWorld, setSelectedWorld] = useState<1 | 2 | 3>(1);
  const [stageIndex, setStageIndex] = useState<number>(0); // 0..14
  const [phase, setPhase] = useState<'select' | 'playing' | 'clear' | 'gameover'>('select');
  const [lives, setLives] = useState(3);
  const [combo, setCombo] = useState(0);
  const [defeatedCount, setDefeatedCount] = useState(0);
  const [activeHintIds, setActiveHintIds] = useState<Set<string>>(new Set());
  const [litKeyId, setLitKeyId] = useState<{ id: string; kind: 'ok' | 'miss' } | null>(null);

  const stage: StageConfig = MARIO_STAGES[stageIndex] || MARIO_STAGES[0];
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

  const startStageByIndex = useCallback((idx: number) => {
    const safeIdx = Math.max(0, Math.min(MARIO_STAGES.length - 1, idx));
    const target = MARIO_STAGES[safeIdx];
    setStageIndex(safeIdx);
    setSelectedWorld(target.world);
    stageRef.current = target;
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

      const zoneMaxX = st.isBoss ? HIT_MAX_X + 55 : HIT_MAX_X + 22;
      const inZone = obstaclesRef.current
        .filter((o) => !o.defeated && o.x >= HIT_MIN_X - 20 && o.x <= zoneMaxX)
        .sort((a, b) => a.x - b.x);

      const front = inZone[0];
      if (!front) {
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

      front.hitIds.add(keyId);
      flashKey(keyId, 'ok');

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

        if (defeatedCountRef.current >= st.totalEnemies) {
          phaseRef.current = 'clear';
          setPhase('clear');
          play8BitEvent(st.isBoss ? 'victory' : 'clear');
          onClearStage(st.code);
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

        const front = obstaclesRef.current
          .filter((o) => !o.defeated && o.x <= HIT_MAX_X + 55)
          .sort((a, b) => a.x - b.x)[0];
        const hint = new Set<string>();
        if (front) {
          for (const k of front.keys) {
            if (!front.hitIds.has(k.id)) hint.add(k.id);
          }
        }
        setActiveHintIds(hint);
      }

      if (phaseRef.current === 'clear' && st.isBoss) {
        bowserFallYRef.current = Math.min(120, bowserFallYRef.current + 140 * dt);
      }

      if (marioYRef.current < GROUND_Y - 48 || marioVyRef.current !== 0) {
        marioYRef.current += marioVyRef.current * dt;
        marioVyRef.current += 1550 * dt;
        if (marioYRef.current >= GROUND_Y - 48) {
          marioYRef.current = GROUND_Y - 48;
          marioVyRef.current = 0;
        }
      }

      fireballsRef.current = fireballsRef.current
        .map((f) => ({ ...f, x: f.x + f.vx * dt }))
        .filter((f) => f.x < CANVAS_W - 72);

      if (bowserFlashRef.current > 0) bowserFlashRef.current = Math.max(0, bowserFlashRef.current - dt * 4);
      if (shakeRef.current > 0) shakeRef.current = Math.max(0, shakeRef.current - dt * 5);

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

        const sx = scrollXRef.current;
        if (st.isBoss) {
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(0, GROUND_Y + 12, CANVAS_W, CANVAS_H - GROUND_Y);
          ctx.fillStyle = '#facc15';
          for (let lx = 0; lx < CANVAS_W; lx += 24) {
            const wave = Math.sin(now / 180 + lx) * 3;
            ctx.fillRect(lx, GROUND_Y + 12 + wave, 14, 5);
          }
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
          ctx.fillStyle = '#facc15';
          ctx.fillRect(CANVAS_W - 22, GROUND_Y - 26, 12, 10);
          ctx.fillStyle = '#e5e7eb';
          ctx.fillRect(CANVAS_W - 18, GROUND_Y - 16, 4, 16);
        } else {
          if (st.world === 3 && st.indexInWorld === 1) {
            // Twinkling stars on World 3-1
            ctx.fillStyle = '#fef08a';
            for (let i = 0; i < 14; i++) {
              const starX = (((i * 37 - sx * 0.5) % CANVAS_W) + CANVAS_W) % CANVAS_W;
              ctx.fillRect(starX, 18 + (i % 5) * 24, 3, 3);
            }
          } else if (st.code === '1-1' || st.code === '1-3') {
            ctx.fillStyle = 'rgba(255,255,255,0.88)';
            const cx1 = (((80 - sx * 0.4) % 440) + 440) % 440 - 40;
            ctx.fillRect(cx1, 36, 44, 14);
            ctx.fillRect(cx1 + 8, 26, 28, 12);
          }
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
        const zMax = st.isBoss ? HIT_MAX_X + 35 : HIT_MAX_X;
        ctx.fillStyle = 'rgba(52, 211, 153, 0.14)';
        ctx.fillRect(HIT_MIN_X, 54, zMax - HIT_MIN_X, GROUND_Y - 54);
        ctx.save();
        ctx.strokeStyle = '#34d399';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 2;
        ctx.strokeRect(HIT_MIN_X, 54, zMax - HIT_MIN_X, GROUND_Y - 54);
        ctx.restore();

        if (st.isBoss) {
          const bx = CANVAS_W - 92;
          const by = GROUND_Y - 64 + bowserFallYRef.current + Math.sin(now / 200) * 3;
          ctx.save();
          if (bowserFlashRef.current > 0.3) ctx.globalAlpha = 0.5;
          drawPixels(ctx, BOWSER_SPRITE, bx, by, 4);
          ctx.restore();

          const hpRemain = Math.max(0, st.totalEnemies - defeatedCountRef.current);
          ctx.fillStyle = 'rgba(0,0,0,0.75)';
          ctx.fillRect(CANVAS_W - 156, 12, 144, 22);
          ctx.fillStyle = st.world === 3 ? '#a855f7' : '#ef4444';
          ctx.fillRect(CANVAS_W - 152, 16, Math.round((hpRemain / st.totalEnemies) * 136), 14);
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(
            `${st.world === 3 ? '大魔王' : 'クッパ'} HP ${hpRemain}/${st.totalEnemies}`,
            CANVAS_W - 84,
            26
          );
        } else if (phaseRef.current === 'clear') {
          ctx.fillStyle = '#e5e7eb';
          ctx.fillRect(CANVAS_W - 60, 68, 5, GROUND_Y - 68);
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(CANVAS_W - 57.5, 65, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(CANVAS_W - 92, 74, 32, 22);
        }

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

        for (const o of obstaclesRef.current) {
          const inHit = !o.defeated && o.x >= HIT_MIN_X && o.x <= zMax + 20;
          if (o.enemyKind === 'fireball') {
            ctx.fillStyle = st.world === 3 ? '#c026d3' : '#f97316';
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
            const parts = o.keys.map((k) => (o.hitIds.has(k.id) ? `✓` : k.label));
            const text = parts.join(' + ');
            ctx.font = '900 10.5px sans-serif';
            const tw = Math.max(40, ctx.measureText(text).width + 14);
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

        const mSprite = marioYRef.current < GROUND_Y - 50 ? MARIO_JUMP : MARIO_RUN;
        drawPixels(ctx, mSprite, MARIO_X, marioYRef.current, 3);

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const worldStages = MARIO_STAGES.filter((s) => s.world === selectedWorld);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-sm flex items-center justify-center p-2.5">
      <div className="w-full max-w-md rounded-3xl bg-amber-50 border-2 border-amber-400 shadow-2xl overflow-hidden flex flex-col max-h-[95dvh]">
        {/* Header */}
        <div
          className={`px-3.5 py-2.5 text-white flex items-center justify-between gap-2 ${
            stage.world === 3
              ? 'bg-gradient-to-r from-purple-700 via-rose-700 to-amber-600'
              : stage.world === 2
                ? 'bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600'
                : 'bg-gradient-to-r from-rose-600 via-red-600 to-amber-500'
          }`}
        >
          <div className="min-w-0">
            <h2 className="text-sm font-black leading-tight truncate">
              🏰 STAGE {stage.code} {stage.title}
            </h2>
            <div className="text-[10px] text-amber-100 truncate">{stage.subtitle}</div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onSwitchToCoinJump}
              className="px-2 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-[10px] font-black"
            >
              🪙 コイン連打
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
                ? `🔥 攻撃 ${defeatedCount}/${stage.totalEnemies}`
                : `🚩 残り ${Math.max(0, stage.totalEnemies - defeatedCount)}体`}
            </span>
            {combo >= 2 && (
              <span className="flex items-center gap-0.5 text-orange-400 tabular-nums">
                <Flame className="w-3.5 h-3.5" />
                {combo}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-400">
              制覇 {clearedCodes.length}/15
            </span>
            <div className="flex items-center gap-0.5">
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

          {/* World & Stage Select Overlay */}
          {phase === 'select' && (
            <div className="absolute inset-0 bg-slate-950/88 backdrop-blur-xs p-2.5 flex flex-col justify-between text-white overflow-y-auto">
              {/* World 1 / 2 / 3 Tabs */}
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { w: 1 as const, label: 'WORLD 1', sub: '白鍵・王道', active: 'bg-emerald-500 border-emerald-300 text-white' },
                    { w: 2 as const, label: 'WORLD 2', sub: '黒鍵・高速', active: 'bg-amber-500 border-amber-300 text-amber-950' },
                    { w: 3 as const, label: 'WORLD 3', sub: '最強・伝説', active: 'bg-rose-600 border-rose-300 text-white' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.w}
                    type="button"
                    onClick={() => {
                      setSelectedWorld(tab.w);
                      const firstInWorld = MARIO_STAGES.findIndex((s) => s.world === tab.w);
                      if (firstInWorld >= 0) setStageIndex(firstInWorld);
                    }}
                    className={`rounded-xl py-1 px-1.5 border text-center transition-all ${
                      selectedWorld === tab.w
                        ? `${tab.active} font-black`
                        : 'bg-slate-800/90 border-slate-700 text-slate-300 font-bold'
                    }`}
                  >
                    <div className="text-[11px]">{tab.label}</div>
                    <div className="text-[8.5px] opacity-85">{tab.sub}</div>
                  </button>
                ))}
              </div>

              {/* 5 Stages of Selected World */}
              <div className="space-y-1 my-1.5">
                {worldStages.map((s) => {
                  const globalIdx = MARIO_STAGES.findIndex((m) => m.code === s.code);
                  const selected = stageIndex === globalIdx;
                  const isCleared = clearedCodes.includes(s.code);
                  return (
                    <button
                      key={s.code}
                      type="button"
                      onClick={() => setStageIndex(globalIdx)}
                      className={`w-full rounded-xl px-2.5 py-1.5 border text-left flex items-center justify-between transition-all ${
                        selected
                          ? s.isBoss
                            ? 'bg-gradient-to-r from-rose-600 to-amber-500 border-amber-200 text-white'
                            : 'bg-amber-400 border-amber-200 text-amber-950'
                          : 'bg-slate-800/90 border-slate-700 text-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-black truncate">
                          {s.isBoss ? '👑 ' : ''}{s.code} {s.title}
                        </div>
                        <div className="text-[9.5px] opacity-85 truncate">{s.subtitle}</div>
                      </div>
                      <span className="text-[10px] font-black shrink-0 ml-2">
                        {isCleared ? '✅ クリア' : '挑戦'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => startStageByIndex(stageIndex)}
                className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md active:scale-95"
              >
                <Play className="w-4 h-4 fill-current" />
                STAGE {stage.code} をスタート！
              </button>
            </div>
          )}

          {/* Stage Clear Overlay */}
          {phase === 'clear' && (
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white space-y-3">
              <div className="text-lg font-black text-amber-300 flex items-center gap-1.5">
                <Trophy className="w-5 h-5 text-amber-400" />
                {stage.code === '3-5'
                  ? '👑 大魔王クッパ完全撃破！！'
                  : stage.isBoss
                    ? `🔥 WORLD ${stage.world} クッパ撃破！`
                    : `🏁 STAGE ${stage.code} クリア！`}
              </div>
              <p className="text-xs text-slate-200">
                {stage.code === '3-5'
                  ? '全3ワールド・最強クッパを制覇した伝説のピアニストだ🎉'
                  : 'ナイス演奏！次のステージへ進もう！'}
              </p>
              <div className="flex gap-2">
                {stageIndex < MARIO_STAGES.length - 1 && (
                  <button
                    type="button"
                    onClick={() => startStageByIndex(stageIndex + 1)}
                    className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-black active:scale-95"
                  >
                    次の {MARIO_STAGES[stageIndex + 1].code} へ ▶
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
                  onClick={() => startStageByIndex(stageIndex)}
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

        {/* Onscreen Keyboard (Supports Black Keys & Two-Hand Split!) */}
        {stage.isTwoHand ? (
          <div className="bg-stone-900 p-1.5 space-y-1 select-none touch-manipulation">
            <div className="flex gap-1.5 h-24">
              {/* Left Hand Keys */}
              <div className="grid grid-cols-6 gap-[2px] w-[42%] h-full">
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
                      className={`h-full rounded-b-lg flex flex-col items-center justify-end pb-1.5 font-black text-[8px] border-b-4 transition-all ${
                        lit === 'miss'
                          ? 'bg-rose-400 border-rose-600 text-white'
                          : lit === 'ok'
                            ? 'bg-emerald-300 border-emerald-500 text-emerald-950'
                            : hint
                              ? 'bg-sky-300 border-sky-500 text-sky-950 ring-2 ring-sky-400'
                              : 'bg-sky-50 border-sky-200 text-sky-900'
                      }`}
                    >
                      {k.label.replace('左', '')}
                    </button>
                  );
                })}
              </div>

              {/* Right Hand Keys (with Black Keys Overlay when stage.hasBlackKeys!) */}
              <div className="relative flex-1 h-full">
                <div className="grid grid-cols-7 gap-[2px] h-full">
                  {RIGHT_HAND_WHITE.map((k) => {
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
                        className={`h-full rounded-b-lg flex flex-col items-center justify-end pb-1.5 font-black text-[8.5px] border-b-4 transition-all ${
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

                {stage.hasBlackKeys &&
                  RIGHT_HAND_BLACK.map((bk) => {
                    const kid = `R:${bk.pc}`;
                    const hint = activeHintIds.has(kid);
                    const lit = litKeyId?.id === kid ? litKeyId.kind : null;
                    const leftPct = ((bk.afterIdx + 1) / 7) * 100;
                    return (
                      <button
                        key={kid}
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          handleNoteInput(bk.midi, 'R');
                        }}
                        style={{ left: `calc(${leftPct}% - 5.5%)`, width: '11%' }}
                        className={`absolute top-0 h-[56%] rounded-b-md border border-stone-700 z-10 flex items-end justify-center pb-0.5 text-[7px] font-black transition-all ${
                          lit === 'miss'
                            ? 'bg-rose-500 text-white'
                            : lit === 'ok'
                              ? 'bg-emerald-400 text-emerald-950'
                              : hint
                                ? 'bg-amber-400 text-amber-950 ring-2 ring-amber-300'
                                : 'bg-stone-900 text-stone-200'
                        }`}
                      >
                        {bk.label}
                      </button>
                    );
                  })}
              </div>
            </div>
            <div className="flex justify-between text-[9px] font-bold px-1">
              <span className="text-sky-300">◀ 左手（中央ド未満）</span>
              <span className="text-amber-300">右手（中央ド以上） ▶</span>
            </div>
          </div>
        ) : (
          <div className="relative h-28 bg-stone-800 p-1 select-none touch-manipulation">
            <div className="grid grid-cols-8 gap-[2px] h-full">
              {SINGLE_WHITE_KEYS.map((k) => {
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
                    className={`h-full rounded-b-xl flex flex-col items-center justify-end pb-1.5 transition-all font-black text-xs border-b-4 ${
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

            {SINGLE_BLACK_KEYS.map((bk) => {
              const kid = `R:${bk.pc}`;
              const hint = activeHintIds.has(kid);
              const lit = litKeyId?.id === kid ? litKeyId.kind : null;
              return (
                <button
                  key={bk.midi}
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleNoteInput(bk.midi, 'R');
                  }}
                  style={{ left: `calc(${bk.xRatio * 100}% - 4.4%)`, width: '8.8%' }}
                  className={`absolute top-1 h-[56%] rounded-b-lg border border-stone-700 z-10 flex items-end justify-center pb-1 text-[8px] font-black transition-all ${
                    lit === 'miss'
                      ? 'bg-rose-500 text-white scale-95'
                      : lit === 'ok'
                        ? 'bg-emerald-400 text-emerald-950 scale-95'
                        : hint
                          ? 'bg-amber-400 text-amber-950 ring-2 ring-amber-300'
                          : 'bg-stone-900 text-stone-200'
                  }`}
                >
                  {stage.hasBlackKeys ? bk.label : ''}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
