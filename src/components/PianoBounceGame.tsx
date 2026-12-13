import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Gamepad2, Heart, Play, RotateCcw, Trophy, X } from 'lucide-react';
import { playSfx } from '../lib/sfx';
import { playPreviewTone } from '../lib/soundSynth';

type Difficulty = 'easy' | 'normal' | 'challenge';

interface PianoBounceGameProps {
  bleConnected: boolean;
  highScore: number;
  subscribeNoteOn: (listener: (note: number, velocity: number) => void) => () => void;
  onFinishScore: (score: number) => void;
  onClose: () => void;
}

interface KeyDef {
  midi: number;
  solfege: string;
  isBlack: boolean;
  xRatio: number; // 0..1 center X on canvas
  color: string;
}

const WHITE_KEYS: KeyDef[] = [
  { midi: 60, solfege: 'ド', isBlack: false, xRatio: 0.5 / 8, color: '#ef4444' },
  { midi: 62, solfege: 'レ', isBlack: false, xRatio: 1.5 / 8, color: '#f97316' },
  { midi: 64, solfege: 'ミ', isBlack: false, xRatio: 2.5 / 8, color: '#eab308' },
  { midi: 65, solfege: 'ファ', isBlack: false, xRatio: 3.5 / 8, color: '#22c55e' },
  { midi: 67, solfege: 'ソ', isBlack: false, xRatio: 4.5 / 8, color: '#06b6d4' },
  { midi: 69, solfege: 'ラ', isBlack: false, xRatio: 5.5 / 8, color: '#3b82f6' },
  { midi: 71, solfege: 'シ', isBlack: false, xRatio: 6.5 / 8, color: '#8b5cf6' },
  { midi: 72, solfege: 'ド', isBlack: false, xRatio: 7.5 / 8, color: '#ec4899' },
];

const BLACK_KEYS: KeyDef[] = [
  { midi: 61, solfege: 'ド#', isBlack: true, xRatio: 1 / 8, color: '#fb7185' },
  { midi: 63, solfege: 'レ#', isBlack: true, xRatio: 2 / 8, color: '#fbbf24' },
  { midi: 66, solfege: 'ファ#', isBlack: true, xRatio: 4 / 8, color: '#34d399' },
  { midi: 68, solfege: 'ソ#', isBlack: true, xRatio: 5 / 8, color: '#38bdf8' },
  { midi: 70, solfege: 'ラ#', isBlack: true, xRatio: 6 / 8, color: '#a78bfa' },
];

const ALL_KEYS: KeyDef[] = [...WHITE_KEYS, ...BLACK_KEYS];
const KEY_BY_MIDI = new Map<number, KeyDef>(ALL_KEYS.map((k) => [k.midi, k]));

const DIFFICULTY_CONFIG: Record<
  Difficulty,
  { label: string; desc: string; baseSpeed: number; spawnIntervalMs: number; pool: KeyDef[] }
> = {
  easy: {
    label: 'やさしい',
    desc: '白鍵のみ・ゆっくり',
    baseSpeed: 115,
    spawnIntervalMs: 1450,
    pool: WHITE_KEYS,
  },
  normal: {
    label: 'ふつう',
    desc: '白鍵・スピードアップ',
    baseSpeed: 165,
    spawnIntervalMs: 1050,
    pool: WHITE_KEYS,
  },
  challenge: {
    label: 'チャレンジ',
    desc: '黒鍵あり・本格モード',
    baseSpeed: 185,
    spawnIntervalMs: 980,
    pool: ALL_KEYS,
  },
};

interface Ball {
  id: number;
  midi: number;
  solfege: string;
  color: string;
  x: number; // 0..1 normalized
  y: number; // px
  vx: number;
  vy: number;
  bounced: boolean;
  alpha: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const CANVAS_W = 400;
const CANVAS_H = 340;
const HIT_LINE_Y = CANVAS_H * 0.86;
const BOUNCE_TOP_Y = CANVAS_H * 0.68;
const BOUNCE_BOTTOM_Y = CANVAS_H * 0.97;

export const PianoBounceGame: React.FC<PianoBounceGameProps> = ({
  bleConnected,
  highScore,
  subscribeNoteOn,
  onFinishScore,
  onClose,
}) => {
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [bouncedCount, setBouncedCount] = useState(0);
  const [lives, setLives] = useState(3);
  const [litKeys, setLitKeys] = useState<Record<number, 'hit' | 'miss' | 'press'>>({});

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ballsRef = useRef<Ball[]>([]);
  const sparksRef = useRef<Spark[]>([]);
  const textsRef = useRef<FloatingText[]>([]);
  const nextBallIdRef = useRef(1);
  const lastSpawnMsRef = useRef(0);
  const lastMissMsRef = useRef(0);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const bouncedRef = useRef(0);
  const livesRef = useRef(3);
  const phaseRef = useRef<'ready' | 'playing' | 'gameover'>('ready');
  const difficultyRef = useRef<Difficulty>('easy');
  const rewardGivenRef = useRef(false);

  phaseRef.current = phase;
  difficultyRef.current = difficulty;

  const flashKey = useCallback((midi: number, kind: 'hit' | 'miss' | 'press') => {
    setLitKeys((prev) => ({ ...prev, [midi]: kind }));
    window.setTimeout(() => {
      setLitKeys((prev) => {
        const next = { ...prev };
        delete next[midi];
        return next;
      });
    }, 220);
  }, []);

  const finishGame = useCallback(() => {
    if (phaseRef.current === 'gameover') return;
    phaseRef.current = 'gameover';
    setPhase('gameover');
    if (!rewardGivenRef.current && scoreRef.current > 0) {
      rewardGivenRef.current = true;
      onFinishScore(scoreRef.current);
    }
  }, [onFinishScore]);

  const startGame = useCallback(() => {
    ballsRef.current = [];
    sparksRef.current = [];
    textsRef.current = [];
    scoreRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    bouncedRef.current = 0;
    livesRef.current = 3;
    rewardGivenRef.current = false;
    lastSpawnMsRef.current = 0;

    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setBouncedCount(0);
    setLives(3);
    phaseRef.current = 'playing';
    setPhase('playing');
    playSfx('tap');
  }, []);

  // Normalize any 88-key MIDI note into C4..C5 (60..72) so playing in any octave works naturally!
  const mapIncomingNoteToBoard = useCallback((rawMidi: number): number => {
    if (rawMidi >= 60 && rawMidi <= 72) return rawMidi;
    const pc = ((rawMidi % 12) + 12) % 12;
    return 60 + pc;
  }, []);

  const handleKeyInput = useCallback(
    (rawMidi: number, playAudio: boolean) => {
      const mapped = mapIncomingNoteToBoard(rawMidi);
      if (playAudio) {
        playPreviewTone(mapped, 92, false);
      }

      if (phaseRef.current !== 'playing') {
        flashKey(mapped, 'press');
        return;
      }

      // Find the lowest unbounced ball matching this key (or pitch class for C4/C5 forgiveness)
      const candidates = ballsRef.current
        .filter((b) => {
          if (b.bounced) return false;
          if (b.y < BOUNCE_TOP_Y || b.y > BOUNCE_BOTTOM_Y) return false;
          if (b.midi === mapped) return true;
          // Allow C4 (60) and C5 (72) to match if played from another octave
          if ((mapped === 60 || mapped === 72) && (b.midi === 60 || b.midi === 72) && rawMidi !== 60 && rawMidi !== 72) {
            return true;
          }
          return false;
        })
        .sort((a, b) => b.y - a.y);

      const target = candidates[0];
      if (!target) {
        // Mistouch is NG! Reset combo and lose 1 life (with 200ms debounce so a single stray press doesn't double-drain)
        flashKey(mapped, 'miss');
        const nowPerf = performance.now();
        if (nowPerf - lastMissMsRef.current > 200) {
          lastMissMsRef.current = nowPerf;
          comboRef.current = 0;
          livesRef.current -= 1;
          setCombo(0);
          setLives(Math.max(0, livesRef.current));
          playSfx('error');

          const keyDef = KEY_BY_MIDI.get(mapped);
          const kx = (keyDef ? keyDef.xRatio : 0.5) * CANVAS_W;
          textsRef.current.push({
            x: kx,
            y: HIT_LINE_Y - 12,
            text: 'NG! ミスタッチ',
            color: '#fb7185',
            life: 1,
          });

          if (livesRef.current <= 0) {
            finishGame();
          }
        }
        return;
      }

      // Bounce the ball upward with juicy physics!
      const dist = Math.abs(target.y - HIT_LINE_Y);
      const isPerfect = dist <= 26;
      target.bounced = true;
      target.vy = isPerfect ? -560 : -460;
      target.vx = (Math.random() - 0.5) * 190;

      comboRef.current += 1;
      if (comboRef.current > maxComboRef.current) {
        maxComboRef.current = comboRef.current;
      }
      bouncedRef.current += 1;

      const basePts = isPerfect ? 150 : 100;
      const comboBonus = Math.min(200, comboRef.current * 10);
      scoreRef.current += basePts + comboBonus;

      setScore(scoreRef.current);
      setCombo(comboRef.current);
      setMaxCombo(maxComboRef.current);
      setBouncedCount(bouncedRef.current);
      flashKey(target.midi, 'hit');

      // Spawn burst sparks
      const px = target.x * CANVAS_W;
      const py = target.y;
      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
        const spd = 80 + Math.random() * 140;
        sparksRef.current.push({
          x: px,
          y: py,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 40,
          color: isPerfect ? '#fde047' : target.color,
          life: 1,
        });
      }

      textsRef.current.push({
        x: px,
        y: py - 14,
        text: isPerfect ? 'PERFECT!' : 'GOOD!',
        color: isPerfect ? '#fde047' : '#38bdf8',
        life: 1,
      });

      playSfx(isPerfect ? 'coin' : 'plant');
    },
    [finishGame, flashKey, mapIncomingNoteToBoard]
  );

  // Subscribe to real-time PX-S1100 / BLE-MIDI / Python Bridge notes
  useEffect(() => {
    return subscribeNoteOn((note) => {
      // Don't double-play speaker audio when connected to real piano
      handleKeyInput(note, !bleConnected);
    });
  }, [bleConnected, handleKeyInput, subscribeNoteOn]);

  // Main 60fps Canvas Game Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');

      if (ctx) {
        // 1. Update physics if playing
        if (phaseRef.current === 'playing') {
          const cfg = DIFFICULTY_CONFIG[difficultyRef.current];
          const speedBoost = 1 + Math.min(0.75, bouncedRef.current * 0.015);
          const interval = Math.max(460, cfg.spawnIntervalMs / speedBoost);

          if (now - lastSpawnMsRef.current >= interval) {
            lastSpawnMsRef.current = now;
            const chosen = cfg.pool[Math.floor(Math.random() * cfg.pool.length)];
            ballsRef.current.push({
              id: nextBallIdRef.current++,
              midi: chosen.midi,
              solfege: chosen.solfege,
              color: chosen.color,
              x: chosen.xRatio,
              y: -22,
              vx: 0,
              vy: cfg.baseSpeed * speedBoost,
              bounced: false,
              alpha: 1,
            });
          }

          const nextBalls: Ball[] = [];
          for (const b of ballsRef.current) {
            if (b.bounced) {
              b.x += (b.vx * dt) / CANVAS_W;
              b.y += b.vy * dt;
              b.vy += 420 * dt; // playful arc gravity
              b.alpha -= dt * 1.45;
              if (b.alpha > 0.05 && b.y > -60) {
                nextBalls.push(b);
              }
            } else {
              b.y += b.vy * dt;
              if (b.y > CANVAS_H + 18) {
                // Missed ball!
                comboRef.current = 0;
                livesRef.current -= 1;
                setCombo(0);
                setLives(Math.max(0, livesRef.current));
                playSfx('error');
                textsRef.current.push({
                  x: b.x * CANVAS_W,
                  y: CANVAS_H - 22,
                  text: 'MISS!',
                  color: '#fb7185',
                  life: 1,
                });
                if (livesRef.current <= 0) {
                  finishGame();
                }
              } else {
                nextBalls.push(b);
              }
            }
          }
          ballsRef.current = nextBalls;
        }

        // Update sparks & floating texts
        sparksRef.current = sparksRef.current
          .map((s) => ({
            ...s,
            x: s.x + s.vx * dt,
            y: s.y + s.vy * dt,
            vy: s.vy + 260 * dt,
            life: s.life - dt * 2.1,
          }))
          .filter((s) => s.life > 0);

        textsRef.current = textsRef.current
          .map((t) => ({
            ...t,
            y: t.y - 46 * dt,
            life: t.life - dt * 1.6,
          }))
          .filter((t) => t.life > 0);

        // 2. Render background
        const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
        bgGrad.addColorStop(0, '#1e1b4b');
        bgGrad.addColorStop(0.7, '#312e81');
        bgGrad.addColorStop(1, '#064e3b');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Vertical lane guides aligned with white keys
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        for (let i = 1; i < 8; i++) {
          const lx = (CANVAS_W / 8) * i;
          ctx.beginPath();
          ctx.moveTo(lx, 0);
          ctx.lineTo(lx, CANVAS_H);
          ctx.stroke();
        }

        // Bounce Zone Glow Band
        ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
        ctx.fillRect(0, BOUNCE_TOP_Y, CANVAS_W, BOUNCE_BOTTOM_Y - BOUNCE_TOP_Y);

        // Hit Line
        ctx.save();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(0, HIT_LINE_Y);
        ctx.lineTo(CANVAS_W, HIT_LINE_Y);
        ctx.stroke();
        ctx.restore();

        // Small "跳ね返しライン" label
        ctx.fillStyle = 'rgba(167, 243, 208, 0.75)';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('▲ ここで鍵盤を弾いてはねかえす！', CANVAS_W - 8, HIT_LINE_Y - 6);

        // Draw Balls
        for (const b of ballsRef.current) {
          const px = b.x * CANVAS_W;
          const py = b.y;
          const inZone = !b.bounced && py >= BOUNCE_TOP_Y && py <= BOUNCE_BOTTOM_Y;
          const radius = b.bounced ? 18 : inZone ? 21 : 18;

          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, b.alpha));

          // Glow ring when inside bounce zone
          if (inZone) {
            ctx.beginPath();
            ctx.arc(px, py, radius + 5, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
            ctx.fill();
          }

          // Main sphere
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fillStyle = b.color;
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();

          // Gloss highlight
          ctx.beginPath();
          ctx.arc(px - 5, py - 6, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.fill();

          // Solfege label
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.solfege, px, py + 1);
          ctx.restore();
        }

        // Draw Sparks
        for (const s of sparksRef.current) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, s.life);
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 3.5 * s.life, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Draw Floating Texts
        for (const t of textsRef.current) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, t.life);
          ctx.fillStyle = t.color;
          ctx.font = '900 14px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(t.text, t.x, t.y);
          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [finishGame]);

  const activeKeyDefs = KEY_BY_MIDI;
  void activeKeyDefs;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-sm flex items-center justify-center p-2.5">
      <div className="w-full max-w-md rounded-3xl bg-amber-50 border-2 border-amber-300 shadow-2xl overflow-hidden flex flex-col max-h-[95dvh]">
        {/* Top Bar */}
        <div className="px-3.5 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="text-sm font-black leading-tight">ぴあのポン！おんぷ玉はねかえし</h2>
              <div className="text-[10px] text-indigo-100">
                {bleConnected ? '🎹 PX-S1100 鍵盤でプレイOK！' : '📱 画面鍵盤タップでプレイ中'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/15 hover:bg-white/25"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* HUD: Score, Combo, Lives, High Score */}
        <div className="px-3 py-2 bg-slate-900 text-white flex items-center justify-between text-xs font-extrabold">
          <div className="flex items-center gap-3">
            <div>
              <span className="text-[10px] text-slate-400 mr-1">SCORE</span>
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

          <div className="flex items-center gap-2">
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
            <div className="text-[10px] text-slate-300 flex items-center gap-0.5 tabular-nums">
              <Trophy className="w-3 h-3 text-amber-400" />
              {Math.max(highScore, score).toLocaleString()}
            </div>
          </div>
        </div>

        {/* Canvas Arena + Overlays */}
        <div className="relative bg-slate-950">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="w-full h-auto block"
          />

          {/* Ready Overlay */}
          {phase === 'ready' && (
            <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white space-y-3">
              <div className="text-lg font-black text-amber-300">
                落ちてくるおんぷ玉をはねかえそう！
              </div>
              <p className="text-xs text-slate-200 max-w-xs leading-relaxed">
                玉が緑のラインに来たら、同じ音の鍵盤を弾いてね！
                ちがう鍵盤や早押し（ミスタッチ）はNGでライフが減るよ🎹✨
              </p>

              <div className="grid grid-cols-3 gap-1.5 w-full max-w-xs">
                {(['easy', 'normal', 'challenge'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      playSfx('tap');
                      setDifficulty(d);
                    }}
                    className={`rounded-xl p-2 border text-center transition-all ${
                      difficulty === d
                        ? 'bg-amber-400 text-amber-950 border-amber-300 font-black'
                        : 'bg-slate-800/90 text-slate-200 border-slate-700 font-bold'
                    }`}
                  >
                    <div className="text-xs">{DIFFICULTY_CONFIG[d].label}</div>
                    <div className="text-[9px] opacity-80 mt-0.5">
                      {DIFFICULTY_CONFIG[d].desc}
                    </div>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={startGame}
                className="px-8 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-sm font-black shadow-lg flex items-center gap-2 active:scale-95"
              >
                <Play className="w-4 h-4 fill-current" />
                スタート！
              </button>
            </div>
          )}

          {/* Game Over Overlay */}
          {phase === 'gameover' && (
            <div className="absolute inset-0 bg-slate-950/82 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white space-y-3">
              <div className="text-xl font-black text-amber-300">🎉 おつかれさま！</div>
              <div className="grid grid-cols-3 gap-2 w-full max-w-xs">
                <div className="rounded-xl bg-slate-800/90 p-2">
                  <div className="text-[10px] text-slate-400">スコア</div>
                  <div className="text-base font-black text-amber-300 tabular-nums">
                    {score.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-800/90 p-2">
                  <div className="text-[10px] text-slate-400">はねかえし</div>
                  <div className="text-base font-black text-emerald-300 tabular-nums">
                    {bouncedCount}回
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
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-black flex items-center gap-1.5 active:scale-95"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  もういちど遊ぶ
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

        {/* Interactive Piano Keyboard (C4..C5) */}
        <div className="relative h-28 bg-stone-800 p-1 select-none touch-manipulation">
          <div className="grid grid-cols-8 gap-[2px] h-full">
            {WHITE_KEYS.map((k) => {
              const state = litKeys[k.midi];
              return (
                <button
                  key={k.midi}
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleKeyInput(k.midi, true);
                  }}
                  className={`h-full rounded-b-xl flex flex-col items-center justify-end pb-2 transition-all font-black text-xs border-b-4 ${
                    state === 'hit'
                      ? 'bg-emerald-300 border-emerald-500 text-emerald-950 scale-[0.97]'
                      : state === 'miss'
                        ? 'bg-rose-400 border-rose-600 text-white scale-[0.97]'
                        : state === 'press'
                          ? 'bg-amber-200 border-amber-400 text-amber-950 scale-[0.98]'
                          : 'bg-white border-stone-300 text-stone-700 active:bg-amber-100'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full mb-1"
                    style={{ backgroundColor: k.color }}
                  />
                  <span>{k.solfege}</span>
                </button>
              );
            })}
          </div>

          {/* Black Keys Overlay */}
          {BLACK_KEYS.map((bk) => {
            const state = litKeys[bk.midi];
            const showLabel = difficulty === 'challenge';
            return (
              <button
                key={bk.midi}
                type="button"
                aria-label={bk.solfege}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleKeyInput(bk.midi, true);
                }}
                style={{ left: `calc(${bk.xRatio * 100}% - 4.4%)`, width: '8.8%' }}
                className={`absolute top-1 h-[56%] rounded-b-lg border border-stone-700 z-10 flex items-end justify-center pb-1 text-[9px] font-black transition-all ${
                  state === 'hit'
                    ? 'bg-emerald-500 text-white scale-95'
                    : state === 'miss'
                      ? 'bg-rose-500 text-white scale-95'
                      : state === 'press'
                        ? 'bg-amber-500 text-stone-950'
                        : 'bg-stone-900 text-stone-300 active:bg-stone-700'
                }`}
              >
                {showLabel ? bk.solfege : ''}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
