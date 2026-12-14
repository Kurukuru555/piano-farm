import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Heart, Lightbulb, Play, RotateCcw, Trophy, X } from 'lucide-react';
import { ChordDef, GuideLevel, MARIO_STAGES, StageConfig } from '../data/marioStages';
import { useForcedLandscape } from '../hooks/useForcedLandscape';
import {
  ensureGrandPianoLoaded,
  getSharedAudioContext,
  isGrandPianoReady,
} from '../lib/grandPiano';
import { playPreviewTone } from '../lib/soundSynth';

interface MarioAdventureGameProps {
  bleConnected: boolean;
  clearedCodes: string[];
  subscribeNoteOn: (listener: (note: number, velocity: number) => void) => () => void;
  onClearStage: (stageCode: string) => void;
  onSwitchToCoinJump: () => void;
  onClose: () => void;
}

// 8-bit Chiptune SFX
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

const GOOMBA = [
  '....HHHH....',
  '..HHHHHHHH..',
  '.HHHHHHHHHH.',
  'HHKKHHHHKKHH',
  'HHWKHHHHKWHH',
  'HHHHHHHHHHHH',
  '.HHHHHHHHHH.',
  '...SSSSSS...',
  '..SSSSSSSS..',
  '..KK....KK..',
  '.KKKK..KKKK.',
];

const KOOPA = [
  '....GGGG....',
  '..GGYGGYGG..',
  '.GGYYYYYYGG.',
  'GGYGGGGGGYGG',
  'GGYGGGGGGYGG',
  '.GGYYYYYYGG.',
  '..WWWWWWWW..',
  '.SS......SS.',
  'SSS......SSS',
];

const SPINY = [
  '..W..W..W...',
  '.WRRWRRWRR..',
  'RRRRRRRRRRRR',
  'RRWWRRRRWWRR',
  'RRRRRRRRRRRR',
  '.YYYYYYYYYY.',
  '..KK....KK..',
];

const BOWSER_SPRITE = [
  '....YYYY....WW..',
  '...YYYYYY..W..W.',
  '..GGGGGGGGWW..W.',
  '.GGWKKGGGGGGGG..',
  '.GGGGGGGGGGGGGG.',
  'GGGGWWWWGGGGDGG.',
  '.GGGRRRRGGGDGGD.',
  '..GGGGGGGGDDGGDD',
  '...YYYYYYDDGGDD.',
  '..YYYYYYYDDGGDD.',
  '..YYYYYYYGGGGGG.',
  '.GGYYYYYYGGGGG..',
  '.GGGYYYYGGGGG...',
  'GGGG....GGGG....',
  'KKK......KKK....',
];

function drawPixels(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  x: number,
  y: number,
  scale: number
) {
  for (let r = 0; r < grid.length; r++) {
    const row = grid[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      const color = PAL[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x + c * scale), Math.round(y + r * scale), scale, scale);
    }
  }
}

// 2-Octave Keyboard layout: C4 (60) .. B5 (83) -> 14 white keys + 10 black keys
interface WhiteKeySpec {
  midi: number;
  pc: number;
  label: string;
  octTag?: string;
}

interface BlackKeySpec {
  midi: number;
  pc: number;
  label: string;
  whiteIndexAfter: number; // 0..13 (left white key index)
}

const WHITE_KEYS_2OCT: WhiteKeySpec[] = [
  { midi: 60, pc: 0, label: 'ド', octTag: 'C4' },
  { midi: 62, pc: 2, label: 'レ' },
  { midi: 64, pc: 4, label: 'ミ' },
  { midi: 65, pc: 5, label: 'ファ' },
  { midi: 67, pc: 7, label: 'ソ' },
  { midi: 69, pc: 9, label: 'ラ' },
  { midi: 71, pc: 11, label: 'シ' },
  { midi: 72, pc: 0, label: 'ド', octTag: 'C5' },
  { midi: 74, pc: 2, label: 'レ' },
  { midi: 76, pc: 4, label: 'ミ' },
  { midi: 77, pc: 5, label: 'ファ' },
  { midi: 79, pc: 7, label: 'ソ' },
  { midi: 81, pc: 9, label: 'ラ' },
  { midi: 83, pc: 11, label: 'シ' },
];

const BLACK_KEYS_2OCT: BlackKeySpec[] = [
  { midi: 61, pc: 1, label: 'C#', whiteIndexAfter: 0 },
  { midi: 63, pc: 3, label: 'E♭', whiteIndexAfter: 1 },
  { midi: 66, pc: 6, label: 'F#', whiteIndexAfter: 3 },
  { midi: 68, pc: 8, label: 'A♭', whiteIndexAfter: 4 },
  { midi: 70, pc: 10, label: 'B♭', whiteIndexAfter: 5 },
  { midi: 73, pc: 1, label: 'C#', whiteIndexAfter: 7 },
  { midi: 75, pc: 3, label: 'E♭', whiteIndexAfter: 8 },
  { midi: 78, pc: 6, label: 'F#', whiteIndexAfter: 10 },
  { midi: 80, pc: 8, label: 'A♭', whiteIndexAfter: 11 },
  { midi: 82, pc: 10, label: 'B♭', whiteIndexAfter: 12 },
];

interface Enemy {
  id: number;
  x: number;
  y: number;
  chord: ChordDef;
  hitPcs: Set<number>;
  defeated: boolean;
  vy: number;
}

interface Fireball {
  x: number;
  y: number;
  vx: number;
}

const CANVAS_W = 540;
const CANVAS_H = 210;
const GROUND_Y = 166;
const MARIO_X = 56;
const HIT_MIN_X = 84;
const HIT_MAX_X = 390;

export const MarioAdventureGame: React.FC<MarioAdventureGameProps> = ({
  bleConnected,
  clearedCodes,
  subscribeNoteOn,
  onClearStage,
  onSwitchToCoinJump,
  onClose,
}) => {
  const { shellStyle } = useForcedLandscape();
  const [selectedWorld, setSelectedWorld] = useState<1 | 2 | 3>(1);
  const [stageIdx, setStageIdx] = useState(0);
  const [phase, setPhase] = useState<'select' | 'playing' | 'clear' | 'gameover'>('select');
  const [guideMode, setGuideMode] = useState<GuideLevel>('full');
  const guideModeRef = useRef<GuideLevel>('full');
  const [lives, setLives] = useState(3);
  const [defeatedCount, setDefeatedCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [litNotes, setLitNotes] = useState<Record<number, 'hit' | 'wrong' | 'press'>>({});
  const [audioLoading, setAudioLoading] = useState(false);
  const [activeChord, setActiveChord] = useState<ChordDef | null>(null);
  const [activeHitPcs, setActiveHitPcs] = useState<number[]>([]);

  const stage = MARIO_STAGES[stageIdx];
  const stageRef = useRef<StageConfig>(stage);
  const phaseRef = useRef(phase);
  const livesRef = useRef(3);
  const defeatedCountRef = useRef(0);
  const spawnedCountRef = useRef(0);
  const comboRef = useRef(0);
  const enemiesRef = useRef<Enemy[]>([]);
  const fireballsRef = useRef<Fireball[]>([]);
  const enemyIdRef = useRef(1);
  const lastSpawnRef = useRef(0);
  const marioYRef = useRef(GROUND_Y - 48);
  const marioVyRef = useRef(0);
  const scrollXRef = useRef(0);
  const bowserFlashRef = useRef(0);
  const bowserFallYRef = useRef(0);
  const shakeRef = useRef(0);
  const clearReportedRef = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    guideModeRef.current = guideMode;
  }, [guideMode]);

  const cycleGuideMode = () => {
    setGuideMode((m) => (m === 'full' ? 'notes' : m === 'notes' ? 'none' : 'full'));
  };

  const flashNote = useCallback((midi: number, kind: 'hit' | 'wrong' | 'press') => {
    setLitNotes((prev) => ({ ...prev, [midi]: kind }));
    window.setTimeout(() => {
      setLitNotes((prev) => {
        if (prev[midi] !== kind) return prev;
        const copy = { ...prev };
        delete copy[midi];
        return copy;
      });
    }, 240);
  }, []);

  const syncNextChordHud = useCallback(() => {
    const next = enemiesRef.current
      .filter((e) => !e.defeated)
      .sort((a, b) => a.x - b.x)[0];
    if (next) {
      setActiveChord(next.chord);
      setActiveHitPcs(Array.from(next.hitPcs));
    } else {
      setActiveChord(null);
      setActiveHitPcs([]);
    }
  }, []);

  const startStage = useCallback(
    async (idx: number) => {
      if (!bleConnected && !isGrandPianoReady()) {
        setAudioLoading(true);
        await ensureGrandPianoLoaded(8000);
        setAudioLoading(false);
      }

      const st = MARIO_STAGES[idx];
    setStageIdx(idx);
    setSelectedWorld(st.world);
    setGuideMode(st.defaultGuide);
    guideModeRef.current = st.defaultGuide;
    stageRef.current = st;
    livesRef.current = 3;
    defeatedCountRef.current = 0;
    spawnedCountRef.current = 0;
    comboRef.current = 0;
    enemiesRef.current = [];
    fireballsRef.current = [];
    marioYRef.current = GROUND_Y - 48;
    marioVyRef.current = 0;
    bowserFlashRef.current = 0;
    bowserFallYRef.current = 0;
    shakeRef.current = 0;
    clearReportedRef.current = false;
    lastSpawnRef.current = performance.now() - st.spawnMs + 650;

    setLives(3);
    setDefeatedCount(0);
    setCombo(0);
    setActiveChord(null);
    setActiveHitPcs([]);
    phaseRef.current = 'playing';
    setPhase('playing');
    play8BitEvent('stomp');
  }, [bleConnected]);

  const handleNoteInput = useCallback(
    (rawMidi: number, fromTouch: boolean) => {
      const pc = ((rawMidi % 12) + 12) % 12;
      // Map incoming note into 2-octave keyboard range (60..83) for visual highlight
      let visualMidi = rawMidi;
      while (visualMidi < 60) visualMidi += 12;
      while (visualMidi > 83) visualMidi -= 12;

      if (fromTouch || !bleConnected) {
        playPreviewTone(visualMidi, 92, false);
      }

      if (phaseRef.current !== 'playing') {
        flashNote(visualMidi, 'press');
        return;
      }

      const st = stageRef.current;
      const zMax = st.isBoss ? HIT_MAX_X + 25 : HIT_MAX_X;

      // Closest active enemy inside the chord hit zone
      const candidates = enemiesRef.current
        .filter((e) => !e.defeated && e.x >= HIT_MIN_X - 18 && e.x <= zMax)
        .sort((a, b) => a.x - b.x);

      const target = candidates[0];
      if (!target) {
        flashNote(visualMidi, 'press');
        return;
      }

      if (!target.chord.pitchClasses.includes(pc)) {
        flashNote(visualMidi, 'wrong');
        return;
      }

      // Valid chord tone hit!
      target.hitPcs.add(pc);
      flashNote(visualMidi, 'hit');

      // Check if all required pitch classes of the chord are completed
      const allDone = target.chord.pitchClasses.every((reqPc) => target.hitPcs.has(reqPc));
      if (allDone) {
        target.defeated = true;
        target.vy = -300;
        marioVyRef.current = -400;
        defeatedCountRef.current += 1;
        comboRef.current += 1;
        setDefeatedCount(defeatedCountRef.current);
        setCombo(comboRef.current);

        if (st.isBoss) {
          fireballsRef.current.push({ x: MARIO_X + 36, y: GROUND_Y - 28, vx: 420 });
          bowserFlashRef.current = 1;
          play8BitEvent('fire');
        } else {
          play8BitEvent('stomp');
        }

        if (defeatedCountRef.current >= st.totalEnemies) {
          phaseRef.current = 'clear';
          setPhase('clear');
          play8BitEvent(st.isBoss ? 'victory' : 'clear');
          if (!clearReportedRef.current) {
            clearReportedRef.current = true;
            onClearStage(st.code);
          }
        }
      }

      syncNextChordHud();
    },
    [bleConnected, flashNote, onClearStage, syncNextChordHud]
  );

  useEffect(() => {
    return subscribeNoteOn((note) => {
      handleNoteInput(note, false);
    });
  }, [subscribeNoteOn, handleNoteInput]);

  // Main game loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const st = stageRef.current;

      if (phaseRef.current === 'playing') {
        scrollXRef.current += st.speedPx * dt;

        // Spawn next chord enemy
        const activeCount = enemiesRef.current.filter((e) => !e.defeated).length;
        const maxConcurrent = st.isBoss ? 2 : 3;
        if (
          spawnedCountRef.current < st.totalEnemies &&
          activeCount < maxConcurrent &&
          now - lastSpawnRef.current >= st.spawnMs
        ) {
          lastSpawnRef.current = now;
          spawnedCountRef.current += 1;
          const prevChord = enemiesRef.current[enemiesRef.current.length - 1]?.chord.symbol;
          let chord = st.chords[Math.floor(Math.random() * st.chords.length)];
          if (st.chords.length > 1 && chord.symbol === prevChord) {
            chord = st.chords[Math.floor(Math.random() * st.chords.length)];
          }
          enemiesRef.current.push({
            id: enemyIdRef.current++,
            x: st.isBoss ? CANVAS_W - 88 : CANVAS_W + 24,
            y: st.isBoss ? GROUND_Y - 34 : GROUND_Y - 30,
            chord,
            hitPcs: new Set(),
            defeated: false,
            vy: 0,
          });
          syncNextChordHud();
        }

        // Move enemies
        let damaged = false;
        let hudChanged = false;
        for (const e of enemiesRef.current) {
          if (e.defeated) {
            e.y += e.vy * dt;
            e.vy += 900 * dt;
            e.x += 55 * dt;
          } else {
            e.x -= st.speedPx * dt;
            if (e.x < MARIO_X + 20) {
              e.defeated = true;
              e.y = CANVAS_H + 100;
              damaged = true;
              hudChanged = true;
            }
          }
        }
        enemiesRef.current = enemiesRef.current.filter((e) => e.y < CANVAS_H + 60);

        if (damaged) {
          livesRef.current -= 1;
          comboRef.current = 0;
          shakeRef.current = 1;
          setLives(Math.max(0, livesRef.current));
          setCombo(0);
          play8BitEvent('hurt');

          if (livesRef.current <= 0) {
            phaseRef.current = 'gameover';
            setPhase('gameover');
          } else if (spawnedCountRef.current >= st.totalEnemies) {
            // Re-spawn so player can still defeat required totalEnemies
            spawnedCountRef.current -= 1;
          }
        }

        if (hudChanged) {
          syncNextChordHud();
        }
      } else if (phaseRef.current === 'clear' && st.isBoss) {
        bowserFallYRef.current = Math.min(180, bowserFallYRef.current + 190 * dt);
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
      if (canvas && ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 3);
        const targetBufW = Math.round(CANVAS_W * dpr);
        const targetBufH = Math.round(CANVAS_H * dpr);
        if (canvas.width !== targetBufW || canvas.height !== targetBufH) {
          canvas.width = targetBufW;
          canvas.height = targetBufH;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
          if (st.world === 3) {
            ctx.fillStyle = '#fef08a';
            for (let i = 0; i < 14; i++) {
              const starX = (((i * 37 - sx * 0.5) % CANVAS_W) + CANVAS_W) % CANVAS_W;
              ctx.fillRect(starX, 18 + (i % 5) * 24, 3, 3);
            }
          } else if (st.code === '1-1' || st.code === '1-3') {
            ctx.fillStyle = 'rgba(255,255,255,0.88)';
            const cx1 = (((80 - sx * 0.4) % 440) + 440) % 440 - 40;
            ctx.fillRect(cx1, 30, 44, 14);
            ctx.fillRect(cx1 + 8, 20, 28, 12);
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

        // Chord Timing Zone
        const zMax = st.isBoss ? HIT_MAX_X + 25 : HIT_MAX_X;
        ctx.fillStyle = 'rgba(52, 211, 153, 0.13)';
        ctx.fillRect(HIT_MIN_X, 46, zMax - HIT_MIN_X, GROUND_Y - 46);
        ctx.save();
        ctx.strokeStyle = '#34d399';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 2;
        ctx.strokeRect(HIT_MIN_X, 46, zMax - HIT_MIN_X, GROUND_Y - 46);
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
          ctx.fillRect(CANVAS_W - 156, 10, 144, 22);
          ctx.fillStyle = st.world === 3 ? '#a855f7' : '#ef4444';
          ctx.fillRect(CANVAS_W - 152, 14, Math.round((hpRemain / st.totalEnemies) * 136), 14);
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(
            `${st.world === 3 ? '大魔王' : 'クッパ'} HP ${hpRemain}/${st.totalEnemies}`,
            CANVAS_W - 84,
            24
          );
        } else if (phaseRef.current === 'clear') {
          ctx.fillStyle = '#e5e7eb';
          ctx.fillRect(CANVAS_W - 60, 62, 5, GROUND_Y - 62);
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(CANVAS_W - 57.5, 59, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(CANVAS_W - 92, 68, 32, 22);
        }

        // Fireballs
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

        // Enemies + Chord Symbol Bubbles
        for (const e of enemiesRef.current) {
          if (e.chord.enemyKind === 'fireball') {
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.arc(e.x + 14, e.y + 12, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(e.x + 12, e.y + 12, 7, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const spr =
              e.chord.enemyKind === 'spiny'
                ? SPINY
                : e.chord.enemyKind === 'koopa'
                  ? KOOPA
                  : GOOMBA;
            drawPixels(ctx, spr, e.x, e.y, 2.6);
          }

          if (!e.defeated) {
            const inZone = e.x >= HIT_MIN_X - 18 && e.x <= zMax;
            const showNoteText = guideModeRef.current !== 'none';
            const noteLine = e.chord.noteNames.join('・');
            const boxW = Math.max(
              58,
              e.chord.symbol.length * 13 + 22,
              showNoteText ? noteLine.length * 8.5 + 16 : 0
            );
            const boxH = showNoteText ? 46 : 34;
            const bx = e.x + 15 - boxW / 2;
            const by = e.y - (boxH + 8);

            ctx.fillStyle = inZone ? 'rgba(16, 185, 129, 0.96)' : 'rgba(15, 23, 42, 0.92)';
            ctx.fillRect(bx, by, boxW, boxH);
            ctx.strokeStyle = inZone ? '#fde047' : '#fbbf24';
            ctx.lineWidth = inZone ? 2.5 : 1.5;
            ctx.strokeRect(bx, by, boxW, boxH);

            // Big chord symbol
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 16px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(e.chord.symbol, e.x + 15, by + 17);

            // Constituent note names on upper canvas when in 'full' or 'notes' mode
            if (showNoteText) {
              ctx.fillStyle = '#fde047';
              ctx.font = '800 9.5px sans-serif';
              ctx.fillText(noteLine, e.x + 15, by + 30);
            }

            // Progress dots for chord tones
            const totalDots = e.chord.pitchClasses.length;
            const dotGap = 9;
            const startDotX = e.x + 15 - ((totalDots - 1) * dotGap) / 2;
            const dotY = showNoteText ? by + 39 : by + 27;
            for (let di = 0; di < totalDots; di++) {
              const reqPc = e.chord.pitchClasses[di];
              const isHit = e.hitPcs.has(reqPc);
              ctx.fillStyle = isHit ? '#fde047' : 'rgba(255,255,255,0.35)';
              ctx.beginPath();
              ctx.arc(startDotX + di * dotGap, dotY, 3, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // Mario sprite
        const jumping = marioYRef.current < GROUND_Y - 50;
        drawPixels(ctx, jumping ? MARIO_JUMP : MARIO_RUN, MARIO_X, marioYRef.current, 3);

        ctx.restore();
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [syncNextChordHud]);

  const worldStages = useMemo(
    () => MARIO_STAGES.filter((s) => s.world === selectedWorld),
    [selectedWorld]
  );

  const guideNoteSet = useMemo(() => {
    // Only light up keys on the 2-octave keyboard in 'full' guide mode!
    if (guideMode !== 'full' || !activeChord) return new Set<number>();
    return new Set(activeChord.notes);
  }, [guideMode, activeChord]);

  const hitPcSet = useMemo(() => new Set(activeHitPcs), [activeHitPcs]);

  return (
    <div
      style={shellStyle}
      className="z-50 flex items-center justify-center bg-slate-950/92 backdrop-blur-xs p-1.5"
    >
      <div className="relative w-full h-full max-w-4xl max-h-[620px] rounded-2xl bg-slate-900 border-2 border-amber-400/70 shadow-2xl overflow-hidden flex flex-col">
        {audioLoading && (
          <div className="absolute inset-0 z-40 bg-slate-950/90 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white space-y-2">
            <div className="w-8 h-8 rounded-full border-4 border-amber-300 border-t-transparent animate-spin" />
            <div className="text-sm font-black text-amber-200">
              🎹 グランドピアノ音源を読み込み中...
            </div>
            <div className="text-[11px] text-slate-300">
              読み込みが完了するとステージが始まります
            </div>
          </div>
        )}
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-1.5 bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 text-white shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-lg">🎹</span>
            <div className="min-w-0">
              <div className="text-sm font-black leading-tight truncate">
                マリオ・コード冒険！
              </div>
              <div className="text-[10px] text-amber-100 font-bold truncate">
                {phase === 'select'
                  ? `全15ステージ・クリア ${clearedCodes.length}/15`
                  : `STAGE ${stage.code} ${stage.title}`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {phase === 'playing' && (
              <button
                type="button"
                onClick={cycleGuideMode}
                className={`px-2 py-1 rounded-full text-[10px] font-black flex items-center gap-1 transition-all ${
                  guideMode === 'full'
                    ? 'bg-amber-300 text-amber-950 shadow-xs'
                    : guideMode === 'notes'
                      ? 'bg-sky-300 text-sky-950 shadow-xs'
                      : 'bg-black/35 text-amber-100 border border-white/25'
                }`}
                title="ガイド3段階切替：フルガイド → 構成音のみ → ガイドOFF"
              >
                <Lightbulb className="w-3 h-3" />
                {guideMode === 'full'
                  ? 'フルガイド'
                  : guideMode === 'notes'
                    ? '構成音のみ'
                    : 'ガイドOFF'}
              </button>
            )}
            <button
              type="button"
              onClick={onSwitchToCoinJump}
              className="px-2 py-1 rounded-full bg-amber-300/25 hover:bg-amber-300/35 text-[10px] font-black text-amber-100"
            >
              🪙コイン
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full bg-black/25 hover:bg-black/40"
              aria-label="閉じる"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* STAGE SELECT */}
        {phase === 'select' && (
          <div className="p-3.5 space-y-2.5 overflow-y-auto">
            {/* World Tabs */}
            <div className="grid grid-cols-3 gap-1.5">
              {([1, 2, 3] as const).map((w) => {
                const wStages = MARIO_STAGES.filter((s) => s.world === w);
                const wCleared = wStages.filter((s) => clearedCodes.includes(s.code)).length;
                const active = selectedWorld === w;
                const label =
                  w === 1 ? 'W1 基本M/m' : w === 2 ? 'W2 黒鍵＆7th' : 'W3 ガイドOFF';
                return (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setSelectedWorld(w)}
                    className={`rounded-xl py-2 px-1.5 text-center border transition-all ${
                      active
                        ? w === 3
                          ? 'bg-purple-600 text-white border-purple-300 shadow-sm'
                          : w === 2
                            ? 'bg-amber-600 text-white border-amber-300 shadow-sm'
                            : 'bg-emerald-600 text-white border-emerald-300 shadow-sm'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    <div className="text-[11px] font-black leading-tight">{label}</div>
                    <div className="text-[10px] opacity-85 mt-0.5 tabular-nums">
                      {wCleared}/5 クリア
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl bg-slate-800/80 border border-slate-700 px-3 py-2 text-[11px] text-amber-100 leading-relaxed">
              {selectedWorld === 1 &&
                '🌱 WORLD 1：まずはメジャー(C/F/G)とマイナー(Am/Dm/Em)から！2オクターブ鍵盤に押さえる位置が光るので安心して覚えられます。'}
              {selectedWorld === 2 &&
                '🔥 WORLD 2：上画面に構成音（ド・ミ・ソ等）を表示＆鍵盤は光らないステップアップ！自分の目で鍵盤を探そう（2-5ボスは完全ガイドOFF）'}
              {selectedWorld === 3 &&
                '👑 WORLD 3：鍵盤ガイドOFF！コード名（C・Am・G7など）を見た瞬間に弾いて大魔王クッパを倒そう！（いつでもガイドONに切替可）'}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {worldStages.map((s) => {
                const globalIdx = MARIO_STAGES.findIndex((x) => x.code === s.code);
                const cleared = clearedCodes.includes(s.code);
                return (
                  <button
                    key={s.code}
                    type="button"
                    onClick={() => startStage(globalIdx)}
                    className={`w-full rounded-2xl p-2.5 border text-left flex items-center justify-between gap-2 transition-all active:scale-[0.98] ${
                      s.isBoss
                        ? 'bg-gradient-to-r from-rose-950 via-red-900 to-amber-900 border-amber-400/80 text-white'
                        : 'bg-slate-800/90 hover:bg-slate-700/90 border-slate-700 text-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded bg-black/40 text-amber-300 text-[10px] font-black">
                          {s.code}
                        </span>
                        <span className="text-xs font-black truncate">{s.title}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-black ${
                            s.defaultGuide === 'full'
                              ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                              : s.defaultGuide === 'notes'
                                ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                                : 'bg-purple-500/25 text-purple-200 border border-purple-400/40'
                          }`}
                        >
                          {s.defaultGuide === 'full'
                            ? '💡フルガイド'
                            : s.defaultGuide === 'notes'
                              ? '🎵構成音のみ'
                              : '⚡ガイドOFF'}
                        </span>
                        {cleared && (
                          <span className="text-[10px] font-black text-amber-300">★クリア</span>
                        )}
                      </div>
                      <div className="text-[10.5px] text-slate-300 mt-0.5 truncate">
                        {s.subtitle}
                      </div>
                    </div>
                    <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-amber-400 text-amber-950 text-[11px] font-black flex items-center gap-1">
                      <Play className="w-3 h-3 fill-current" />
                      開始
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* PLAYING / CLEAR / GAMEOVER */}
        {phase !== 'select' && (
          <>
            {/* Status Bar */}
            <div className="grid grid-cols-3 gap-1 px-3 py-1 bg-slate-950/80 border-b border-slate-800 text-center shrink-0">
              <div className="flex items-center justify-center gap-1">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`w-4 h-4 ${
                      i < lives ? 'text-rose-500 fill-rose-500' : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>
              <div className="text-[11px] font-black text-amber-300 tabular-nums">
                {stage.isBoss
                  ? `ボスHP ${Math.max(0, stage.totalEnemies - defeatedCount)}/${stage.totalEnemies}`
                  : `あと ${Math.max(0, stage.totalEnemies - defeatedCount)}体`}
              </div>
              <div className="flex items-center justify-center gap-1 text-[11px] font-black text-orange-300 tabular-nums">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                {combo}コンボ
              </div>
            </div>

            {/* Canvas */}
            <div className="relative bg-slate-950 flex-1 min-h-0 flex items-center justify-center overflow-hidden">
              <canvas
                ref={canvasRef}
                width={CANVAS_W}
                height={CANVAS_H}
                className="h-full w-auto max-w-full block mx-auto"
              />

              {/* Clear Overlay */}
              {phase === 'clear' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 backdrop-blur-[2px] p-4 text-center">
                  <Trophy className="w-10 h-10 text-amber-300 mb-1" />
                  <div className="text-lg font-black text-amber-300">
                    {stage.code === '3-5'
                      ? '👑 大魔王クッパ完全撃破！！'
                      : stage.isBoss
                        ? `🔥 WORLD ${stage.world} ボス撃破！`
                        : `🎉 STAGE ${stage.code} クリア！`}
                  </div>
                  <div className="text-xs text-slate-200 mt-1">
                    {stage.subtitle} をマスターしたよ！
                  </div>
                  <div className="flex gap-2 mt-3">
                    {stageIdx + 1 < MARIO_STAGES.length && (
                      <button
                        type="button"
                        onClick={() => startStage(stageIdx + 1)}
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black shadow-md"
                      >
                        次のステージ ({MARIO_STAGES[stageIdx + 1].code}) →
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPhase('select')}
                      className="px-3.5 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold"
                    >
                      ステージ選択
                    </button>
                  </div>
                </div>
              )}

              {/* Game Over Overlay */}
              {phase === 'gameover' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-[2px] p-4 text-center">
                  <div className="text-lg font-black text-rose-400">💥 ざんねん！</div>
                  <div className="text-xs text-slate-300 mt-1">
                    ガイドONで押さえる位置を確認しながら再挑戦しよう！
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => startStage(stageIdx)}
                      className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-black flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      もういちど
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhase('select')}
                      className="px-3.5 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold"
                    >
                      ステージ選択
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Next Chord HUD Bar */}
            <div className="px-3 py-1 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-2 shrink-0">
              {activeChord ? (
                <>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2.5 py-1 rounded-xl bg-amber-400 text-amber-950 text-base font-black leading-none shadow-xs">
                      {activeChord.symbol}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold text-slate-400 leading-tight">
                        {activeChord.typeLabel}（{activeChord.pitchClasses.length}音）
                      </div>
                      {guideMode !== 'none' ? (
                        <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                          {activeChord.noteNames.map((name, idx) => {
                            const pc = ((activeChord.notes[idx] % 12) + 12) % 12;
                            const isHit = hitPcSet.has(pc);
                            return (
                              <span
                                key={`${name}-${idx}`}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-black transition-colors ${
                                  isHit
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                                }`}
                              >
                                {name}
                              </span>
                            );
                          })}
                          {guideMode === 'notes' && (
                            <span className="text-[9px] font-bold text-sky-300 ml-1">
                              （鍵盤発光なし）
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="text-[10px] font-black text-purple-300 mt-0.5">
                          ⚡ コード名を見て弾こう！（転回形・別オクターブOK）
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-[11px] font-bold text-slate-400">
                  次のコードが近づいています...
                </div>
              )}

              <button
                type="button"
                onClick={() => setPhase('select')}
                className="shrink-0 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-300"
              >
                一覧へ
              </button>
            </div>

            {/* 2-Octave Piano Keyboard (C4..B5: 14 white keys + 10 black keys) */}
            <div className="px-2 py-1.5 bg-slate-950 border-t border-slate-800 select-none touch-none shrink-0">
              <div className="relative h-[84px] w-full">
                {/* White Keys (14) */}
                <div
                  className="grid h-full gap-[1px]"
                  style={{ gridTemplateColumns: 'repeat(14, minmax(0, 1fr))' }}
                >
                  {WHITE_KEYS_2OCT.map((wk) => {
                    const isGuide = guideNoteSet.has(wk.midi);
                    const isDone = isGuide && hitPcSet.has(wk.pc);
                    const flash = litNotes[wk.midi];

                    let bgClass = 'bg-white text-slate-700 hover:bg-slate-100';
                    if (flash === 'hit' || isDone) {
                      bgClass = 'bg-emerald-400 text-emerald-950 ring-2 ring-emerald-200';
                    } else if (flash === 'wrong') {
                      bgClass = 'bg-rose-400 text-white';
                    } else if (flash === 'press') {
                      bgClass = 'bg-sky-200 text-sky-950';
                    } else if (isGuide) {
                      bgClass =
                        'bg-amber-200 text-amber-950 ring-2 ring-amber-400 shadow-[inset_0_-4px_0_rgba(245,158,11,0.5)]';
                    }

                    return (
                      <button
                        key={wk.midi}
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          handleNoteInput(wk.midi, true);
                        }}
                        className={`relative rounded-b-md border border-slate-400/70 flex flex-col items-center justify-end pb-1 transition-colors ${bgClass}`}
                      >
                        {isGuide && !isDone && (
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse mb-1 shadow-xs" />
                        )}
                        {isDone && (
                          <span className="text-[9px] font-black text-emerald-950 mb-0.5">✓</span>
                        )}
                        <span className="text-[8.5px] font-black leading-none">{wk.label}</span>
                        {wk.octTag && (
                          <span className="text-[7px] font-bold opacity-60 leading-none mt-0.5">
                            {wk.octTag}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Black Keys (10) */}
                {BLACK_KEYS_2OCT.map((bk) => {
                  const isGuide = guideNoteSet.has(bk.midi);
                  const isDone = isGuide && hitPcSet.has(bk.pc);
                  const flash = litNotes[bk.midi];
                  const leftPct = ((bk.whiteIndexAfter + 1) / 14) * 100;

                  let bgClass = 'bg-slate-900 text-slate-300 border-slate-700';
                  if (flash === 'hit' || isDone) {
                    bgClass = 'bg-emerald-500 text-white border-emerald-200 ring-2 ring-emerald-300';
                  } else if (flash === 'wrong') {
                    bgClass = 'bg-rose-500 text-white border-rose-200';
                  } else if (flash === 'press') {
                    bgClass = 'bg-sky-500 text-white border-sky-200';
                  } else if (isGuide) {
                    bgClass =
                      'bg-amber-500 text-amber-950 border-amber-200 ring-2 ring-amber-300 shadow-md';
                  }

                  return (
                    <button
                      key={bk.midi}
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        handleNoteInput(bk.midi, true);
                      }}
                      style={{
                        left: `${leftPct}%`,
                        width: '5.2%',
                        transform: 'translateX(-50%)',
                      }}
                      className={`absolute top-0 h-[58%] z-10 rounded-b-md border flex flex-col items-center justify-end pb-1 transition-colors ${bgClass}`}
                    >
                      {isGuide && !isDone && (
                        <span className="w-2 h-2 rounded-full bg-yellow-100 animate-pulse mb-0.5" />
                      )}
                      {isGuide && (
                        <span className="text-[7px] font-black leading-none">{bk.label}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
