import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Play, RotateCcw, Timer, Trophy, X } from 'lucide-react';
import { getSharedAudioContext } from '../lib/grandPiano';

interface CoinJumpGameProps {
  bleConnected: boolean;
  highScore: number;
  subscribeNoteOn: (listener: (note: number, velocity: number) => void) => () => void;
  onFinishScore: (score: number) => void;
  onSwitchToAdventure?: () => void;
  onClose: () => void;
}

// 8-bit Famicom-style square wave sound effects
function play8BitSfx(kind: 'ready' | 'coin' | '1up' | 'bump'): void {
  const ctx = getSharedAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const square = (freq: number, start: number, dur: number, gainPeak = 0.14, endFreq?: number) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now + start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + start + dur);
    }
    g.gain.setValueAtTime(gainPeak, now + start);
    g.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + dur + 0.01);
  };

  if (kind === 'ready') {
    // Classic quick jump-prep chirp
    square(330, 0, 0.08, 0.1, 560);
  } else if (kind === 'coin') {
    // Iconic B5 (987.77Hz) -> E6 (1318.51Hz) 8-bit coin chime!
    square(987.77, 0, 0.08, 0.14);
    square(1318.51, 0.075, 0.32, 0.14);
  } else if (kind === '1up') {
    // Classic 1UP arpeggio (E5-G5-E6-C6-D6-G6)
    const freqs = [659.25, 783.99, 1318.51, 1046.5, 1174.66, 1567.98];
    freqs.forEach((f, idx) => square(f, idx * 0.075, 0.09, 0.13));
  } else if (kind === 'bump') {
    // Low thud on mistouch
    square(150, 0, 0.12, 0.15, 75);
  }
}

// 12x16 Famicom-style pixel art sprite maps
// Palette: R=red cap/shirt, S=skin, H=hair/mustache/shoes, B=blue overalls, Y=yellow buttons, .=transparent
const PALETTE: Record<string, string> = {
  R: '#e52521',
  S: '#fbd0a0',
  H: '#6b3e11',
  B: '#1d4ed8',
  Y: '#facc15',
  W: '#ffffff',
};

const SPRITE_STAND = [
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
  'SS.BBBBBB.SS',
  '..BBB..BBB..',
  '.HHH....HHH.',
  'HHHH....HHHH',
];

const SPRITE_JUMP = [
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

const SPRITE_CROUCH = [
  '............',
  '............',
  '...RRRRR....',
  '..RRRRRRRRR.',
  '..HHHSSHS...',
  '.HSHSSSHSS..',
  '.HSHHSSSHSS.',
  '.HHSSSSHHHH.',
  '...SSSSSS...',
  '.RRRBBBBBRR.',
  'SS.BYBBYB.SS',
  '..BBBBBBBB..',
  '.BBB....BBB.',
  '.HHH....HHH.',
  'HHHH....HHHH',
  '............',
];

function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  x: number,
  y: number,
  pixelSize: number
): void {
  for (let row = 0; row < grid.length; row++) {
    const line = grid[row];
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      const color = PALETTE[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(
        Math.round(x + col * pixelSize),
        Math.round(y + row * pixelSize),
        pixelSize,
        pixelSize
      );
    }
  }
}

interface PopCoin {
  x: number;
  y: number;
  vy: number;
  spin: number;
  life: number;
  label: string;
}

const CANVAS_W = 400;
const CANVAS_H = 290;
const GROUND_Y = 236;
const BLOCK_BASE_Y = 104;
const GAME_DURATION_SEC = 30;
const COMBO_WINDOW_MS = 1600;

// Onscreen keyboard from A4(69) to G5(79) so B4(71)=シ and E5(76)=ミ are right in the center!
const KEYS = [
  { midi: 69, label: 'ラ', pc: 9 },
  { midi: 71, label: 'シ', pc: 11, isTarget: 'B' as const },
  { midi: 72, label: 'ド', pc: 0 },
  { midi: 74, label: 'レ', pc: 2 },
  { midi: 76, label: 'ミ', pc: 4, isTarget: 'E' as const },
  { midi: 77, label: 'ファ', pc: 5 },
  { midi: 79, label: 'ソ', pc: 7 },
];

export const CoinJumpGame: React.FC<CoinJumpGameProps> = ({
  bleConnected,
  highScore,
  subscribeNoteOn,
  onFinishScore,
  onSwitchToAdventure,
  onClose,
}) => {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [score, setScore] = useState(0);
  const [coinsHit, setCoinsHit] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION_SEC);
  const [expectStep, setExpectStep] = useState<'B' | 'E'>('B');
  const [litKey, setLitKey] = useState<{ midi: number; kind: 'ok' | 'miss' } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<'ready' | 'playing' | 'gameover'>('ready');
  const expectStepRef = useRef<'B' | 'E'>('B');
  const scoreRef = useRef(0);
  const coinsHitRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const lastStepTimeRef = useRef(0);
  const endWallMsRef = useRef(0);
  const finishSentRef = useRef(false);

  // Animation refs
  const marioYRef = useRef(GROUND_Y - 48);
  const marioVyRef = useRef(0);
  const marioStateRef = useRef<'stand' | 'crouch' | 'jump'>('stand');
  const blockBumpYRef = useRef(0);
  const blockBumpVyRef = useRef(0);
  const scrollXRef = useRef(0);
  const popCoinsRef = useRef<PopCoin[]>([]);
  const shakeRef = useRef(0);

  phaseRef.current = phase;
  expectStepRef.current = expectStep;

  const flashKey = useCallback((midi: number, kind: 'ok' | 'miss') => {
    setLitKey({ midi, kind });
    window.setTimeout(() => setLitKey(null), 180);
  }, []);

  const startGame = useCallback(() => {
    scoreRef.current = 0;
    coinsHitRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    expectStepRef.current = 'B';
    lastStepTimeRef.current = performance.now();
    endWallMsRef.current = performance.now() + GAME_DURATION_SEC * 1000;
    finishSentRef.current = false;
    popCoinsRef.current = [];
    marioYRef.current = GROUND_Y - 48;
    marioVyRef.current = 0;
    marioStateRef.current = 'stand';
    blockBumpYRef.current = 0;
    blockBumpVyRef.current = 0;

    setScore(0);
    setCoinsHit(0);
    setCombo(0);
    setMaxCombo(0);
    setTimeLeft(GAME_DURATION_SEC);
    setExpectStep('B');
    phaseRef.current = 'playing';
    setPhase('playing');
    play8BitSfx('ready');
  }, []);

  const handleNoteInput = useCallback(
    (rawMidi: number) => {
      const pc = ((rawMidi % 12) + 12) % 12; // 11 = B (シ), 4 = E (ミ)
      const displayMidi = pc === 11 ? 71 : pc === 4 ? 76 : rawMidi;

      if (phaseRef.current !== 'playing') {
        if (pc === 11) play8BitSfx('ready');
        else if (pc === 4) play8BitSfx('coin');
        flashKey(displayMidi, 'ok');
        return;
      }

      const now = performance.now();

      if (expectStepRef.current === 'B') {
        if (pc === 11) {
          // Step 1: シ (B) -> Crouch & prepare jump!
          expectStepRef.current = 'E';
          setExpectStep('E');
          lastStepTimeRef.current = now;
          marioStateRef.current = 'crouch';
          flashKey(71, 'ok');
          play8BitSfx('ready');
        } else {
          // Mistouch!
          comboRef.current = 0;
          setCombo(0);
          shakeRef.current = 1;
          flashKey(displayMidi, 'miss');
          play8BitSfx('bump');
        }
      } else {
        // Expecting ミ (E)
        if (pc === 4) {
          // Step 2: ミ (E) -> JUMP & HIT COIN BLOCK!
          const withinTempo = now - lastStepTimeRef.current <= COMBO_WINDOW_MS;
          comboRef.current = withinTempo ? comboRef.current + 1 : 1;
          if (comboRef.current > maxComboRef.current) {
            maxComboRef.current = comboRef.current;
          }
          coinsHitRef.current += 1;

          const gain = 100 + Math.min(300, (comboRef.current - 1) * 20);
          scoreRef.current += gain;

          expectStepRef.current = 'B';
          setExpectStep('B');
          lastStepTimeRef.current = now;
          setScore(scoreRef.current);
          setCoinsHit(coinsHitRef.current);
          setCombo(comboRef.current);
          setMaxCombo(maxComboRef.current);
          flashKey(76, 'ok');

          // Launch Mario upward to bonk the ? block!
          marioStateRef.current = 'jump';
          marioYRef.current = GROUND_Y - 56;
          marioVyRef.current = -470;
          blockBumpYRef.current = -14;
          blockBumpVyRef.current = 120;

          const isMilestone = comboRef.current > 0 && comboRef.current % 10 === 0;
          play8BitSfx(isMilestone ? '1up' : 'coin');

          popCoinsRef.current.push({
            x: CANVAS_W / 2,
            y: BLOCK_BASE_Y - 12,
            vy: -240,
            spin: 0,
            life: 1,
            label: isMilestone ? '1UP!' : `+${gain}`,
          });
        } else if (pc === 11) {
          // Pressed B again -> stay ready without harsh penalty, just reset combo
          comboRef.current = 0;
          setCombo(0);
          lastStepTimeRef.current = now;
          marioStateRef.current = 'crouch';
          flashKey(71, 'miss');
          play8BitSfx('bump');
        } else {
          // Wrong note!
          comboRef.current = 0;
          setCombo(0);
          expectStepRef.current = 'B';
          setExpectStep('B');
          marioStateRef.current = 'stand';
          shakeRef.current = 1;
          flashKey(displayMidi, 'miss');
          play8BitSfx('bump');
        }
      }
    },
    [flashKey]
  );

  // Subscribe to real-time PX-S1100 BLE-MIDI notes
  useEffect(() => {
    return subscribeNoteOn((note) => {
      handleNoteInput(note);
    });
  }, [handleNoteInput, subscribeNoteOn]);

  // Main 60fps 8-bit Pixel Art Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (phaseRef.current === 'playing') {
        const remainSec = Math.max(0, (endWallMsRef.current - now) / 1000);
        setTimeLeft(Math.ceil(remainSec));

        // Reset combo if idle too long
        if (comboRef.current > 0 && now - lastStepTimeRef.current > COMBO_WINDOW_MS + 400) {
          comboRef.current = 0;
          setCombo(0);
        }

        if (remainSec <= 0) {
          phaseRef.current = 'gameover';
          setPhase('gameover');
          if (!finishSentRef.current && scoreRef.current > 0) {
            finishSentRef.current = true;
            onFinishScore(scoreRef.current);
          }
        }

        // Scroll retro scenery faster as combo increases
        scrollXRef.current = (scrollXRef.current + (48 + Math.min(140, comboRef.current * 8)) * dt) % 400;
      }

      // Mario jump physics
      if (marioStateRef.current === 'jump') {
        marioYRef.current += marioVyRef.current * dt;
        marioVyRef.current += 1650 * dt;
        // Ceiling collide with ? block
        if (marioYRef.current < BLOCK_BASE_Y + 34) {
          marioYRef.current = BLOCK_BASE_Y + 34;
          marioVyRef.current = Math.abs(marioVyRef.current) * 0.25;
        }
        if (marioYRef.current >= GROUND_Y - 48) {
          marioYRef.current = GROUND_Y - 48;
          marioVyRef.current = 0;
          marioStateRef.current = expectStepRef.current === 'E' ? 'crouch' : 'stand';
        }
      }

      // ? Block bump physics
      if (blockBumpYRef.current < 0 || blockBumpVyRef.current !== 0) {
        blockBumpYRef.current += blockBumpVyRef.current * dt;
        if (blockBumpYRef.current >= 0) {
          blockBumpYRef.current = 0;
          blockBumpVyRef.current = 0;
        }
      }

      if (shakeRef.current > 0) {
        shakeRef.current = Math.max(0, shakeRef.current - dt * 5);
      }

      // Popping coins physics
      popCoinsRef.current = popCoinsRef.current
        .map((c) => ({
          ...c,
          y: c.y + c.vy * dt,
          vy: c.vy + 680 * dt,
          spin: c.spin + dt * 16,
          life: c.life - dt * 1.4,
        }))
        .filter((c) => c.life > 0);

      // Render crisp 8-bit Famicom Canvas
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.save();
        if (shakeRef.current > 0) {
          ctx.translate((Math.random() - 0.5) * 6 * shakeRef.current, 0);
        }

        // Classic NES bright sky blue
        ctx.fillStyle = '#5c94fc';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        const sx = scrollXRef.current;

        // Pixel Clouds
        const drawCloud = (cx: number, cy: number) => {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx + 8, cy, 32, 12);
          ctx.fillRect(cx, cy + 8, 48, 12);
          ctx.fillStyle = '#93c5fd';
          ctx.fillRect(cx + 4, cy + 16, 40, 4);
        };
        drawCloud(((60 - sx * 0.4) % 460 + 460) % 460 - 50, 34);
        drawCloud(((260 - sx * 0.4) % 460 + 460) % 460 - 50, 52);

        // Pixel Green Hill
        const hillX = ((120 - sx * 0.6) % 480 + 480) % 480 - 60;
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(hillX, GROUND_Y - 24, 72, 24);
        ctx.fillRect(hillX + 12, GROUND_Y - 40, 48, 16);
        ctx.fillRect(hillX + 24, GROUND_Y - 52, 24, 12);

        // Pixel Warp Pipe
        const pipeX = ((330 - sx) % 460 + 460) % 460 - 40;
        ctx.fillStyle = '#15803d';
        ctx.fillRect(pipeX, GROUND_Y - 44, 38, 14);
        ctx.fillRect(pipeX + 4, GROUND_Y - 30, 30, 30);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(pipeX + 6, GROUND_Y - 42, 6, 10);
        ctx.fillRect(pipeX + 8, GROUND_Y - 30, 5, 30);
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = 2;
        ctx.strokeRect(pipeX, GROUND_Y - 44, 38, 14);
        ctx.strokeRect(pipeX + 4, GROUND_Y - 30, 30, 30);

        // Classic Brick Ground
        ctx.fillStyle = '#c84c0c';
        ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
        ctx.fillStyle = '#fca5a5';
        ctx.fillRect(0, GROUND_Y, CANVAS_W, 4);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 2;
        const brickOffset = -(sx % 28);
        for (let bx = brickOffset; bx < CANVAS_W + 28; bx += 28) {
          ctx.strokeRect(bx, GROUND_Y + 4, 28, 24);
          ctx.strokeRect(bx - 14, GROUND_Y + 28, 28, 26);
        }

        // Flanking Brick Blocks + Center Golden "?" Coin Block
        const blockX = CANVAS_W / 2 - 20;
        const blockY = BLOCK_BASE_Y + blockBumpYRef.current;

        // Left & Right decorative brick blocks
        for (const offset of [-44, 44]) {
          ctx.fillStyle = '#b45309';
          ctx.fillRect(blockX + offset, BLOCK_BASE_Y, 40, 40);
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 2;
          ctx.strokeRect(blockX + offset, BLOCK_BASE_Y, 40, 40);
          ctx.beginPath();
          ctx.moveTo(blockX + offset, BLOCK_BASE_Y + 20);
          ctx.lineTo(blockX + offset + 40, BLOCK_BASE_Y + 20);
          ctx.stroke();
        }

        // Center ? Block (animated shimmer)
        const shimmer = Math.sin(now / 180) > 0;
        ctx.fillStyle = shimmer ? '#f59e0b' : '#eab308';
        ctx.fillRect(blockX, blockY, 40, 40);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 3;
        ctx.strokeRect(blockX, blockY, 40, 40);
        // Corner rivets
        ctx.fillStyle = '#78350f';
        ctx.fillRect(blockX + 4, blockY + 4, 3, 3);
        ctx.fillRect(blockX + 33, blockY + 4, 3, 3);
        ctx.fillRect(blockX + 4, blockY + 33, 3, 3);
        ctx.fillRect(blockX + 33, blockY + 33, 3, 3);
        // Pixel "?"
        ctx.fillStyle = '#fffbeb';
        ctx.font = '900 24px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', blockX + 20, blockY + 22);

        // Popping Spinning 8-bit Coins
        for (const c of popCoinsRef.current) {
          const widthScale = Math.max(0.25, Math.abs(Math.cos(c.spin)));
          ctx.save();
          ctx.globalAlpha = Math.max(0, c.life);
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 2;
          const cw = 18 * widthScale;
          ctx.fillRect(c.x - cw / 2, c.y - 12, cw, 24);
          ctx.strokeRect(c.x - cw / 2, c.y - 12, cw, 24);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(c.x - cw / 4, c.y - 7, cw / 2, 14);

          ctx.fillStyle = c.label === '1UP!' ? '#4ade80' : '#ffffff';
          ctx.font = '900 13px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(c.label, c.x, c.y - 18);
          ctx.restore();
        }

        // Draw 8-bit Famicom Plumber Character!
        const sprite =
          marioStateRef.current === 'jump'
            ? SPRITE_JUMP
            : marioStateRef.current === 'crouch'
              ? SPRITE_CROUCH
              : SPRITE_STAND;
        drawPixelSprite(ctx, sprite, CANVAS_W / 2 - 18, marioYRef.current, 3);

        // Top-center Target Note Prompt Banner
        if (phaseRef.current === 'playing') {
          const isB = expectStepRef.current === 'B';
          ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.fillRect(CANVAS_W / 2 - 86, 12, 172, 34);
          ctx.strokeStyle = isB ? '#38bdf8' : '#facc15';
          ctx.lineWidth = 2;
          ctx.strokeRect(CANVAS_W / 2 - 86, 12, 172, 34);

          ctx.fillStyle = '#ffffff';
          ctx.font = '900 15px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(
            isB ? 'つぎ ▶ 【 シ (B) 】' : 'つぎ ▶ 【 ミ (E) 】ジャンプ！',
            CANVAS_W / 2,
            29
          );
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [onFinishScore]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-sm flex items-center justify-center p-2.5">
      <div className="w-full max-w-md rounded-3xl bg-amber-50 border-2 border-amber-400 shadow-2xl overflow-hidden flex flex-col max-h-[95dvh]">
        {/* Header */}
        <div className="px-3.5 py-2.5 bg-gradient-to-r from-rose-600 via-red-600 to-amber-500 text-white flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black leading-tight">🪙 マリオジャンプ！コインコンボ</h2>
            <div className="text-[10px] text-amber-100">
              {bleConnected
                ? '🎹 PX-S1100 の「シ → ミ」でジャンプ！'
                : '📱 鍵盤の「シ → ミ」をタップでジャンプ！'}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {onSwitchToAdventure && (
              <button
                type="button"
                onClick={onSwitchToAdventure}
                className="px-2 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-[10px] font-black"
              >
                🏰 5ステージ冒険へ
              </button>
            )}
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
          <div className="flex items-center gap-3">
            <div>
              <span className="text-[10px] text-amber-300 mr-1">🪙</span>
              <span className="text-base font-black text-amber-300 tabular-nums">
                {score.toLocaleString()}
              </span>
            </div>
            {combo >= 2 && (
              <span className="flex items-center gap-0.5 text-orange-400 tabular-nums">
                <Flame className="w-3.5 h-3.5" />
                {combo}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-sky-300 tabular-nums">
              <Timer className="w-3.5 h-3.5" />
              {timeLeft}秒
            </span>
            <span className="text-[10px] text-slate-300 flex items-center gap-0.5 tabular-nums">
              <Trophy className="w-3 h-3 text-amber-400" />
              {Math.max(highScore, score).toLocaleString()}
            </span>
          </div>
        </div>

        {/* 8-bit Pixel Art Stage */}
        <div className="relative bg-sky-500">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="w-full h-auto block"
            style={{ imageRendering: 'pixelated' }}
          />

          {/* Ready Overlay */}
          {phase === 'ready' && (
            <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white space-y-3">
              <div className="text-lg font-black text-amber-300">
                「シ → ミ」でコインブロックを叩け！
              </div>
              <p className="text-xs text-slate-200 max-w-xs leading-relaxed">
                <strong>シ (B)</strong> で構えて、テンポよく <strong>ミ (E)</strong> を弾くとジャンプしてコインゲット！
                30秒間にミスタッチせず連続コンボを決めよう（10コンボごとに1UP✨）
              </p>
              <button
                type="button"
                onClick={startGame}
                className="px-8 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-amber-950 text-sm font-black shadow-lg flex items-center gap-2 active:scale-95"
              >
                <Play className="w-4 h-4 fill-current" />
                スタート！（30秒）
              </button>
            </div>
          )}

          {/* Game Over Overlay */}
          {phase === 'gameover' && (
            <div className="absolute inset-0 bg-slate-950/82 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white space-y-3">
              <div className="text-xl font-black text-amber-300">🏁 タイムアップ！</div>
              <div className="grid grid-cols-3 gap-2 w-full max-w-xs">
                <div className="rounded-xl bg-slate-800/90 p-2">
                  <div className="text-[10px] text-slate-400">スコア</div>
                  <div className="text-base font-black text-amber-300 tabular-nums">
                    {score.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-800/90 p-2">
                  <div className="text-[10px] text-slate-400">コイン数</div>
                  <div className="text-base font-black text-yellow-300 tabular-nums">
                    {coinsHit}枚
                  </div>
                </div>
                <div className="rounded-xl bg-slate-800/90 p-2">
                  <div className="text-[10px] text-slate-400">最大コンボ</div>
                  <div className="text-base font-black text-orange-300 tabular-nums">
                    {maxCombo}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={startGame}
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-black flex items-center gap-1.5 active:scale-95"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  もういちど挑戦
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold active:scale-95"
                >
                  農園へ戻る
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Onscreen Piano Keys (Highlighting シ & ミ!) */}
        <div className="h-24 bg-stone-800 p-1 select-none touch-manipulation">
          <div className="grid grid-cols-7 gap-[2px] h-full">
            {KEYS.map((k) => {
              const isExpected = phase === 'playing' && k.isTarget === expectStep;
              const isLitOk = litKey?.midi === k.midi && litKey.kind === 'ok';
              const isLitMiss = litKey?.midi === k.midi && litKey.kind === 'miss';

              return (
                <button
                  key={k.midi}
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleNoteInput(k.midi);
                  }}
                  className={`h-full rounded-b-xl flex flex-col items-center justify-end pb-2 transition-all font-black text-xs border-b-4 ${
                    isLitMiss
                      ? 'bg-rose-400 border-rose-600 text-white scale-95'
                      : isLitOk
                        ? 'bg-emerald-300 border-emerald-500 text-emerald-950 scale-95'
                        : isExpected
                          ? 'bg-amber-300 border-amber-500 text-amber-950 ring-2 ring-amber-400'
                          : k.isTarget
                            ? 'bg-amber-50 border-amber-300 text-amber-900'
                            : 'bg-white border-stone-300 text-stone-500'
                  }`}
                >
                  {k.isTarget && (
                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-rose-500 text-white mb-1">
                      {k.isTarget === 'B' ? '①構え' : '②跳ぶ'}
                    </span>
                  )}
                  <span>{k.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
