import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Gamepad2, Heart, Infinity as InfinityIcon, Play, RotateCcw, Square, Trophy, X } from 'lucide-react';
import {
  BOUNCE_SONGS,
  BOUNCE_SONGS_BY_DIFFICULTY,
  BounceSong,
  SongDifficulty,
} from '../data/bounceSongs';
import { playGmDrum } from '../lib/drumSynth';
import { playSfx } from '../lib/sfx';
import { playPreviewTone } from '../lib/soundSynth';

type Difficulty = SongDifficulty | 'drum';
type DrumLevel = 'easy' | 'normal' | 'hard';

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
  drumLabel: string;
  drumMidi: number; // GM Drum MIDI note (36..48)
  isBlack: boolean;
  xRatio: number; // 0..1 center X on canvas
  color: string;
  drumColor: string;
}

const WHITE_KEYS: KeyDef[] = [
  { midi: 60, drumMidi: 36, solfege: 'ド', drumLabel: 'キック', isBlack: false, xRatio: 0.5 / 8, color: '#ef4444', drumColor: '#ef4444' },
  { midi: 62, drumMidi: 38, solfege: 'レ', drumLabel: 'スネア', isBlack: false, xRatio: 1.5 / 8, color: '#f97316', drumColor: '#f59e0b' },
  { midi: 64, drumMidi: 40, solfege: 'ミ', drumLabel: 'Eスネ', isBlack: false, xRatio: 2.5 / 8, color: '#eab308', drumColor: '#fb923c' },
  { midi: 65, drumMidi: 41, solfege: 'ファ', drumLabel: 'Lタム', isBlack: false, xRatio: 3.5 / 8, color: '#22c55e', drumColor: '#a855f7' },
  { midi: 67, drumMidi: 43, solfege: 'ソ', drumLabel: 'Fタム', isBlack: false, xRatio: 4.5 / 8, color: '#06b6d4', drumColor: '#8b5cf6' },
  { midi: 69, drumMidi: 45, solfege: 'ラ', drumLabel: 'Mタム', isBlack: false, xRatio: 5.5 / 8, color: '#3b82f6', drumColor: '#6366f1' },
  { midi: 71, drumMidi: 47, solfege: 'シ', drumLabel: 'Hタム', isBlack: false, xRatio: 6.5 / 8, color: '#8b5cf6', drumColor: '#3b82f6' },
  { midi: 72, drumMidi: 48, solfege: 'ド', drumLabel: 'クラッシュ', isBlack: false, xRatio: 7.5 / 8, color: '#ec4899', drumColor: '#eab308' },
];

const BLACK_KEYS: KeyDef[] = [
  { midi: 61, drumMidi: 37, solfege: 'ド#', drumLabel: 'リム', isBlack: true, xRatio: 1 / 8, color: '#fb7185', drumColor: '#f43f5e' },
  { midi: 63, drumMidi: 39, solfege: 'レ#', drumLabel: 'クラップ', isBlack: true, xRatio: 2 / 8, color: '#fbbf24', drumColor: '#ec4899' },
  { midi: 66, drumMidi: 42, solfege: 'ファ#', drumLabel: 'HH閉', isBlack: true, xRatio: 4 / 8, color: '#34d399', drumColor: '#06b6d4' },
  { midi: 68, drumMidi: 44, solfege: 'ソ#', drumLabel: 'HH踏', isBlack: true, xRatio: 5 / 8, color: '#38bdf8', drumColor: '#0ea5e9' },
  { midi: 70, drumMidi: 46, solfege: 'ラ#', drumLabel: 'HH開', isBlack: true, xRatio: 6 / 8, color: '#a78bfa', drumColor: '#14b8a6' },
];

const ALL_KEYS: KeyDef[] = [...WHITE_KEYS, ...BLACK_KEYS];
const KEY_BY_MIDI = new Map<number, KeyDef>(ALL_KEYS.map((k) => [k.midi, k]));
const KEY_BY_DRUM_MIDI = new Map<number, KeyDef>(ALL_KEYS.map((k) => [k.drumMidi, k]));

const DRUM_LEVEL_CONFIG: Record<
  DrumLevel,
  {
    label: string;
    desc: string;
    baseSpeed: number;
    spawnIntervalMs: number;
    patterns: number[][][];
  }
> = {
  easy: {
    label: 'かんたん',
    desc: '3点基本・ゆっくり',
    baseSpeed: 118,
    spawnIntervalMs: 780,
    patterns: [
      [[36, 42], [42], [38, 42], [42], [36, 42], [42], [38, 42], [42]],
      [[36], [42], [38], [42], [36, 42], [42], [38, 42], [42]],
    ],
  },
  normal: {
    label: 'ふつう',
    desc: 'HH開＆クラッシュ',
    baseSpeed: 150,
    spawnIntervalMs: 600,
    patterns: [
      [[36, 42], [42], [38, 42], [42], [36, 42], [36, 42], [38, 42], [46]],
      [[36, 48], [42], [38, 42], [42], [36, 42], [42], [38, 42], [42]],
      [[36, 42], [46], [36, 38], [42], [36, 42], [46], [36, 38], [42]],
    ],
  },
  hard: {
    label: 'むずかしい',
    desc: '高速＆タム回し',
    baseSpeed: 192,
    spawnIntervalMs: 460,
    patterns: [
      [[36, 48], [42], [38, 42], [36], [36, 42], [46], [38, 39], [42]],
      [[36, 42], [36], [38, 42], [42], [47], [45], [41], [36, 48]],
      [[36, 42], [46], [38, 42], [36, 42], [47, 45], [41], [38, 42], [36, 48]],
    ],
  },
};

function getLapTempoMult(lap: number): number {
  return Math.min(1.95, Number((0.75 + (lap - 1) * 0.15).toFixed(2)));
}

interface Ball {
  id: number;
  stepId: number;
  midi: number;
  drumMidi: number;
  label: string;
  color: string;
  x: number;
  y: number;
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
const CANVAS_H = 330;
const HIT_LINE_Y = CANVAS_H * 0.86;
const BOUNCE_TOP_Y = CANVAS_H * 0.67;
const BOUNCE_BOTTOM_Y = CANVAS_H * 0.97;

export const PianoBounceGame: React.FC<PianoBounceGameProps> = ({
  bleConnected,
  highScore,
  subscribeNoteOn,
  onFinishScore,
  onClose,
}) => {
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [drumLevel, setDrumLevel] = useState<DrumLevel>('easy');
  const [selectedSongId, setSelectedSongId] = useState<string>(BOUNCE_SONGS[0].id);
  const [practiceMode, setPracticeMode] = useState(false);

  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [bouncedCount, setBouncedCount] = useState(0);
  const [lives, setLives] = useState(3);
  const [lap, setLap] = useState(1);
  const [songStepProgress, setSongStepProgress] = useState(0);
  const [lapBanner, setLapBanner] = useState<string | null>(null);
  const [litKeys, setLitKeys] = useState<Record<number, 'hit' | 'miss' | 'press'>>({});

  const selectedSong = useMemo<BounceSong>(
    () => BOUNCE_SONGS.find((s) => s.id === selectedSongId) || BOUNCE_SONGS[0],
    [selectedSongId]
  );

  const isDrumMode = difficulty === 'drum';
  const tempoMult = getLapTempoMult(lap);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ballsRef = useRef<Ball[]>([]);
  const sparksRef = useRef<Spark[]>([]);
  const textsRef = useRef<FloatingText[]>([]);
  const phaseRef = useRef(phase);
  const difficultyRef = useRef(difficulty);
  const drumLevelRef = useRef(drumLevel);
  const songRef = useRef<BounceSong>(selectedSong);
  const practiceModeRef = useRef(practiceMode);

  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const bouncedRef = useRef(0);
  const livesRef = useRef(3);
  const lapRef = useRef(1);
  const nextBallIdRef = useRef(1);
  const nextStepIdRef = useRef(1);
  const lastSpawnMsRef = useRef(0);
  const nextSpawnDelayMsRef = useRef(600);
  const lastMissMsRef = useRef(0);
  const drumStepIndexRef = useRef(0);
  const drumPatternIndexRef = useRef(0);
  const melodyStepIdxRef = useRef(0);
  const awaitingLapEndRef = useRef(false);
  const lapPauseUntilRef = useRef(0);
  const rewardGivenRef = useRef(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    difficultyRef.current = difficulty;
  }, [difficulty]);
  useEffect(() => {
    drumLevelRef.current = drumLevel;
  }, [drumLevel]);
  useEffect(() => {
    songRef.current = selectedSong;
  }, [selectedSong]);
  useEffect(() => {
    practiceModeRef.current = practiceMode;
  }, [practiceMode]);

  const flashKey = useCallback((midi: number, state: 'hit' | 'miss' | 'press') => {
    setLitKeys((prev) => ({ ...prev, [midi]: state }));
    window.setTimeout(() => {
      setLitKeys((prev) => {
        if (prev[midi] !== state) return prev;
        const next = { ...prev };
        delete next[midi];
        return next;
      });
    }, 180);
  }, []);

  const finishGame = useCallback(() => {
    if (phaseRef.current === 'gameover') return;
    phaseRef.current = 'gameover';
    setPhase('gameover');
    setLapBanner(null);
    if (!practiceModeRef.current && !rewardGivenRef.current && scoreRef.current > 0) {
      rewardGivenRef.current = true;
      onFinishScore(scoreRef.current);
    }
  }, [onFinishScore]);

  const startGame = useCallback(
    (overrideSong?: BounceSong) => {
      if (overrideSong) {
        setSelectedSongId(overrideSong.id);
        songRef.current = overrideSong;
      }
      ballsRef.current = [];
      sparksRef.current = [];
      textsRef.current = [];
      scoreRef.current = 0;
      comboRef.current = 0;
      maxComboRef.current = 0;
      bouncedRef.current = 0;
      livesRef.current = 3;
      lapRef.current = 1;
      rewardGivenRef.current = false;
      lastSpawnMsRef.current = performance.now();
      nextSpawnDelayMsRef.current = 550;
      drumStepIndexRef.current = 0;
      drumPatternIndexRef.current = 0;
      melodyStepIdxRef.current = 0;
      awaitingLapEndRef.current = false;
      lapPauseUntilRef.current = 0;

      setScore(0);
      setCombo(0);
      setMaxCombo(0);
      setBouncedCount(0);
      setLives(3);
      setLap(1);
      setSongStepProgress(0);
      setLapBanner(null);
      phaseRef.current = 'playing';
      setPhase('playing');
      playSfx('tap');
    },
    []
  );

  const mapIncomingNoteToBoard = useCallback((rawMidi: number, drumMode: boolean): number => {
    if (drumMode) {
      if (rawMidi >= 36 && rawMidi <= 48) return rawMidi + 24;
      if (rawMidi === 49) return 72;
      if (rawMidi === 51) return 70;
      if (rawMidi >= 60 && rawMidi <= 72) return rawMidi;
      const pc = ((rawMidi % 12) + 12) % 12;
      return 60 + pc;
    }

    if (rawMidi >= 60 && rawMidi <= 72) return rawMidi;
    const pc = ((rawMidi % 12) + 12) % 12;
    return 60 + pc;
  }, []);

  const handleKeyInput = useCallback(
    (rawMidi: number, velocity: number, fromTouch: boolean) => {
      const drumMode = difficultyRef.current === 'drum';
      const mapped = mapIncomingNoteToBoard(rawMidi, drumMode);
      const keyDef = KEY_BY_MIDI.get(mapped);

      if (drumMode) {
        const gmNote = keyDef ? keyDef.drumMidi : 36;
        playGmDrum(gmNote, velocity);
      } else if (fromTouch || !bleConnected) {
        playPreviewTone(mapped, velocity, false);
      }

      if (phaseRef.current !== 'playing') {
        flashKey(mapped, 'press');
        return;
      }

      const candidates = ballsRef.current
        .filter((b) => {
          if (b.bounced) return false;
          if (b.y < BOUNCE_TOP_Y || b.y > BOUNCE_BOTTOM_Y) return false;
          if (b.midi === mapped) return true;
          if (
            !drumMode &&
            (mapped === 60 || mapped === 72) &&
            (b.midi === 60 || b.midi === 72) &&
            rawMidi !== 60 &&
            rawMidi !== 72
          ) {
            return true;
          }
          return false;
        })
        .sort((a, b) => b.y - a.y);

      const target = candidates[0];
      if (!target) {
        flashKey(mapped, 'miss');
        const nowPerf = performance.now();
        if (nowPerf - lastMissMsRef.current > 200) {
          lastMissMsRef.current = nowPerf;
          comboRef.current = 0;
          setCombo(0);

          const kx = (keyDef ? keyDef.xRatio : 0.5) * CANVAS_W;
          if (practiceModeRef.current) {
            // Practice mode: never lose life, never stop
            textsRef.current.push({
              x: kx,
              y: HIT_LINE_Y - 12,
              text: 'おしい！',
              color: '#cbd5e1',
              life: 0.85,
            });
          } else {
            livesRef.current -= 1;
            setLives(Math.max(0, livesRef.current));
            if (!drumMode) playSfx('error');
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
        }
        return;
      }

      const dist = Math.abs(target.y - HIT_LINE_Y);
      const isPerfect = dist <= 28;
      target.bounced = true;
      target.vy = isPerfect ? -560 : -460;
      target.vx = (Math.random() - 0.5) * 190;

      comboRef.current += 1;
      if (comboRef.current > maxComboRef.current) {
        maxComboRef.current = comboRef.current;
      }
      bouncedRef.current += 1;

      if (!practiceModeRef.current) {
        const basePts = isPerfect ? 150 : 100;
        const comboBonus = Math.min(200, comboRef.current * 10);
        const tempoBonus = Math.round((basePts + comboBonus) * getLapTempoMult(lapRef.current));
        scoreRef.current += tempoBonus;
        setScore(scoreRef.current);
      }

      setCombo(comboRef.current);
      setMaxCombo(maxComboRef.current);
      setBouncedCount(bouncedRef.current);
      flashKey(target.midi, 'hit');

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

      if (!drumMode) {
        playSfx(isPerfect ? 'coin' : 'plant');
      }
    },
    [bleConnected, finishGame, flashKey, mapIncomingNoteToBoard]
  );

  useEffect(() => {
    return subscribeNoteOn((note, velocity) => {
      handleKeyInput(note, velocity, false);
    });
  }, [handleKeyInput, subscribeNoteOn]);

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
        if (phaseRef.current === 'playing') {
          const mode = difficultyRef.current;
          const drumCfg = DRUM_LEVEL_CONFIG[drumLevelRef.current];
          const song = songRef.current;
          const currentTempo = getLapTempoMult(lapRef.current);

          if (mode === 'drum') {
            const speedBoost = 1 + Math.min(0.3, bouncedRef.current * 0.004);
            const requiredDelay = Math.max(320, drumCfg.spawnIntervalMs / speedBoost);
            if (now - lastSpawnMsRef.current >= requiredDelay) {
              lastSpawnMsRef.current = now;
              const stepId = nextStepIdRef.current++;
              const patterns = drumCfg.patterns;
              const pattern = patterns[drumPatternIndexRef.current % patterns.length];
              const stepNotes = pattern[drumStepIndexRef.current % pattern.length];

              for (const gmNote of stepNotes) {
                const kDef = KEY_BY_DRUM_MIDI.get(gmNote);
                if (!kDef) continue;
                ballsRef.current.push({
                  id: nextBallIdRef.current++,
                  stepId,
                  midi: kDef.midi,
                  drumMidi: kDef.drumMidi,
                  label: kDef.drumLabel,
                  color: kDef.drumColor,
                  x: kDef.xRatio,
                  y: -22,
                  vx: 0,
                  vy: drumCfg.baseSpeed * speedBoost,
                  bounced: false,
                  alpha: 1,
                });
              }

              drumStepIndexRef.current += 1;
              if (drumStepIndexRef.current >= pattern.length) {
                drumStepIndexRef.current = 0;
                if (nextStepIdRef.current % 16 === 0) {
                  drumPatternIndexRef.current =
                    (drumPatternIndexRef.current + 1) % patterns.length;
                }
              }
            }
          } else {
            // Single-song stage with tempo-up laps!
            if (lapPauseUntilRef.current > 0) {
              if (now >= lapPauseUntilRef.current) {
                lapPauseUntilRef.current = 0;
                setLapBanner(null);
                lastSpawnMsRef.current = now;
                nextSpawnDelayMsRef.current = 350;
              }
            } else if (awaitingLapEndRef.current) {
              // Wait until all remaining unbounced balls from this lap finish
              const anyRemaining = ballsRef.current.some((b) => !b.bounced);
              if (!anyRemaining) {
                awaitingLapEndRef.current = false;
                const finishedLap = lapRef.current;
                const nextLap = finishedLap + 1;
                const nextTempo = getLapTempoMult(nextLap);
                lapRef.current = nextLap;
                melodyStepIdxRef.current = 0;
                setLap(nextLap);
                setSongStepProgress(0);
                setLapBanner(
                  `🎉 ${finishedLap}周クリア！次はテンポUP（×${nextTempo.toFixed(2)}）`
                );
                playSfx('harvest');
                lapPauseUntilRef.current = now + 2100;
              }
            } else if (now - lastSpawnMsRef.current >= nextSpawnDelayMsRef.current) {
              lastSpawnMsRef.current = now;
              const stepId = nextStepIdRef.current++;
              const step = song.steps[melodyStepIdxRef.current];
              if (step) {
                const chosen = KEY_BY_MIDI.get(step.midi) || WHITE_KEYS[0];
                ballsRef.current.push({
                  id: nextBallIdRef.current++,
                  stepId,
                  midi: chosen.midi,
                  drumMidi: chosen.drumMidi,
                  label: chosen.solfege,
                  color: chosen.color,
                  x: chosen.xRatio,
                  y: -22,
                  vx: 0,
                  vy: song.baseFallSpeed * currentTempo,
                  bounced: false,
                  alpha: 1,
                });

                melodyStepIdxRef.current += 1;
                setSongStepProgress(melodyStepIdxRef.current);

                if (melodyStepIdxRef.current >= song.steps.length) {
                  awaitingLapEndRef.current = true;
                } else {
                  nextSpawnDelayMsRef.current = Math.max(
                    220,
                    (song.baseBeatMs * step.beats) / currentTempo
                  );
                }
              }
            }
          }

          // Update balls
          const nextBalls: Ball[] = [];
          for (const b of ballsRef.current) {
            if (b.bounced) {
              b.x += (b.vx * dt) / CANVAS_W;
              b.y += b.vy * dt;
              b.vy += 420 * dt;
              b.alpha -= dt * 1.45;
              if (b.alpha > 0.05 && b.y > -60) {
                nextBalls.push(b);
              }
            } else {
              b.y += b.vy * dt;
              if (b.y > CANVAS_H + 18) {
                comboRef.current = 0;
                setCombo(0);
                if (practiceModeRef.current) {
                  // Practice mode: don't lose life, keep going smoothly
                  textsRef.current.push({
                    x: b.x * CANVAS_W,
                    y: CANVAS_H - 22,
                    text: 'パス',
                    color: '#94a3b8',
                    life: 0.75,
                  });
                } else {
                  livesRef.current -= 1;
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
                }
              } else {
                nextBalls.push(b);
              }
            }
          }
          ballsRef.current = nextBalls;
        }

        // Update sparks & texts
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

        // Render background
        const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
        if (difficultyRef.current === 'drum') {
          bgGrad.addColorStop(0, '#0f172a');
          bgGrad.addColorStop(0.7, '#3b0764');
          bgGrad.addColorStop(1, '#7c2d12');
        } else {
          bgGrad.addColorStop(0, '#1e1b4b');
          bgGrad.addColorStop(0.7, '#312e81');
          bgGrad.addColorStop(1, '#064e3b');
        }
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Lane guides
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        for (let i = 1; i < 8; i++) {
          const lx = (CANVAS_W / 8) * i;
          ctx.beginPath();
          ctx.moveTo(lx, 0);
          ctx.lineTo(lx, CANVAS_H);
          ctx.stroke();
        }

        // Bounce zone
        ctx.fillStyle =
          difficultyRef.current === 'drum'
            ? 'rgba(251, 191, 36, 0.16)'
            : 'rgba(16, 185, 129, 0.16)';
        ctx.fillRect(0, BOUNCE_TOP_Y, CANVAS_W, BOUNCE_BOTTOM_Y - BOUNCE_TOP_Y);

        ctx.save();
        ctx.strokeStyle = difficultyRef.current === 'drum' ? '#fbbf24' : '#34d399';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(0, HIT_LINE_Y);
        ctx.lineTo(CANVAS_W, HIT_LINE_Y);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = 'rgba(254, 243, 199, 0.78)';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(
          difficultyRef.current === 'drum'
            ? '▲ 同時押しOK！ここでビートを刻もう！'
            : '▲ ここで鍵盤を弾いてはねかえす！',
          CANVAS_W - 8,
          HIT_LINE_Y - 6
        );

        // Drum simultaneous beams
        const unbouncedByStep = new Map<number, Ball[]>();
        for (const b of ballsRef.current) {
          if (b.bounced) continue;
          const list = unbouncedByStep.get(b.stepId) || [];
          list.push(b);
          unbouncedByStep.set(b.stepId, list);
        }
        for (const group of unbouncedByStep.values()) {
          if (group.length >= 2) {
            const xs = group.map((g) => g.x * CANVAS_W);
            const minX = Math.min(...xs);
            const maxX = Math.max(...xs);
            const avgY = group[0].y;
            ctx.save();
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(minX, avgY);
            ctx.lineTo(maxX, avgY);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Balls
        for (const b of ballsRef.current) {
          const px = b.x * CANVAS_W;
          const py = b.y;
          const inZone = !b.bounced && py >= BOUNCE_TOP_Y && py <= BOUNCE_BOTTOM_Y;
          const radius = b.bounced ? 18 : inZone ? 21 : 18;

          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, b.alpha));

          if (inZone) {
            ctx.beginPath();
            ctx.arc(px, py, radius + 5, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
            ctx.fill();
          }

          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fillStyle = b.color;
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(px - 5, py - 6, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.font = b.label.length >= 4 ? '900 8.5px sans-serif' : '900 10.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.label, px, py + 1);
          ctx.restore();
        }

        // Sparks
        for (const s of sparksRef.current) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, s.life);
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 3.5 * s.life, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Floating texts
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

  const currentTabSongs = !isDrumMode ? BOUNCE_SONGS_BY_DIFFICULTY[difficulty] : [];
  const showBlackLabels = isDrumMode || selectedSong.hasBlackKeys;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-sm flex items-center justify-center p-2">
      <div className="w-full max-w-md rounded-3xl bg-amber-50 border-2 border-amber-300 shadow-2xl overflow-hidden flex flex-col max-h-[96dvh]">
        {/* Top Bar */}
        <div
          className={`px-3.5 py-2.5 text-white flex items-center justify-between ${
            isDrumMode
              ? 'bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600'
              : 'bg-gradient-to-r from-indigo-600 to-purple-600'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Gamepad2 className="w-5 h-5 text-amber-200 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-black leading-tight truncate">
                {isDrumMode ? 'ぴあのポン！🥁 GMドラム' : 'ぴあのポン！全16曲ステージ'}
              </h2>
              <div className="text-[10px] text-amber-100 truncate">
                {isDrumMode
                  ? '📱 スマホドラム音源（GM配列）'
                  : bleConnected
                    ? '🎹 PX-S1100 鍵盤でプレイOK！'
                    : '📱 画面鍵盤タップでプレイ中'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {phase === 'playing' && (
              <button
                type="button"
                onClick={finishGame}
                className="px-2 py-1 rounded-full bg-black/30 hover:bg-black/45 text-[10px] font-black flex items-center gap-1"
              >
                <Square className="w-2.5 h-2.5 fill-current" />
                終了
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full bg-white/15 hover:bg-white/25"
              aria-label="閉じる"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* HUD: Score / Practice badge, Combo, Lives, High Score */}
        <div className="px-3 py-1.5 bg-slate-900 text-white flex items-center justify-between text-xs font-extrabold">
          <div className="flex items-center gap-2.5">
            {practiceMode ? (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 text-[10px] font-black">
                🌱 練習モード（点数なし）
              </span>
            ) : (
              <div>
                <span className="text-[10px] text-slate-400 mr-1">SCORE</span>
                <span className="text-base font-black text-amber-300 tabular-nums">
                  {score.toLocaleString()}
                </span>
              </div>
            )}
            {combo >= 2 && (
              <span className="flex items-center gap-0.5 text-orange-400 tabular-nums">
                <Flame className="w-3.5 h-3.5" />
                {combo}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {practiceMode ? (
              <span className="flex items-center gap-0.5 text-emerald-300 text-[11px] font-black">
                <InfinityIcon className="w-4 h-4" />
                ミスOK
              </span>
            ) : (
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
            )}
            {!practiceMode && (
              <div className="text-[10px] text-slate-300 flex items-center gap-0.5 tabular-nums">
                <Trophy className="w-3 h-3 text-amber-400" />
                {Math.max(highScore, score).toLocaleString()}
              </div>
            )}
          </div>
        </div>

        {/* Song Progress & Tempo Bar (during Melody play) */}
        {phase === 'playing' && !isDrumMode && (
          <div className="px-3 py-1 bg-slate-950 border-b border-slate-800 flex items-center gap-2 text-[10px] text-amber-100">
            <span className="font-black truncate max-w-[44%]">{selectedSong.title}</span>
            <span className="px-1.5 py-0.5 rounded bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 font-black tabular-nums shrink-0">
              {lap}周目 ×{tempoMult.toFixed(2)}
            </span>
            <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-all duration-150"
                style={{
                  width: `${Math.min(100, Math.round((songStepProgress / selectedSong.steps.length) * 100))}%`,
                }}
              />
            </div>
            <span className="font-bold tabular-nums text-slate-300 shrink-0">
              {songStepProgress}/{selectedSong.steps.length}
            </span>
          </div>
        )}

        {/* Canvas Arena + Overlays */}
        <div className="relative bg-slate-950">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="w-full h-auto block"
          />

          {/* Lap Clear Celebration Banner */}
          {phase === 'playing' && lapBanner && (
            <div className="pointer-events-none absolute inset-x-3 top-1/3 z-20 rounded-2xl bg-gradient-to-r from-amber-500/95 via-yellow-400/95 to-emerald-400/95 text-slate-950 px-3 py-2.5 text-center shadow-xl border-2 border-white">
              <div className="text-sm font-black">{lapBanner}</div>
              <div className="text-[10px] font-bold opacity-85 mt-0.5">
                そのまま自動でスタートします！
              </div>
            </div>
          )}

          {/* Ready / Stage Select Overlay */}
          {phase === 'ready' && (
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-xs flex flex-col p-3 text-white overflow-y-auto space-y-2.5">
              {/* Mode Toggle: Scored vs Practice */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('tap');
                    setPracticeMode(false);
                  }}
                  className={`rounded-xl py-1.5 px-2 border text-center transition-all ${
                    !practiceMode
                      ? 'bg-amber-400 text-amber-950 border-amber-200 font-black'
                      : 'bg-slate-800/90 text-slate-300 border-slate-700 font-bold'
                  }`}
                >
                  <div className="text-[11px]">🏆 本番モード</div>
                  <div className="text-[9px] opacity-80">ミスNG・スコア記録</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('tap');
                    setPracticeMode(true);
                  }}
                  className={`rounded-xl py-1.5 px-2 border text-center transition-all ${
                    practiceMode
                      ? 'bg-emerald-400 text-emerald-950 border-emerald-200 font-black'
                      : 'bg-slate-800/90 text-slate-300 border-slate-700 font-bold'
                  }`}
                >
                  <div className="text-[11px]">🌱 練習モード</div>
                  <div className="text-[9px] opacity-80">ミスOK・止まらない・点数なし</div>
                </button>
              </div>

              {/* Category Tabs */}
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'easy', label: '★かんたん', count: '5曲' },
                    { id: 'normal', label: '★★ふつう', count: '6曲' },
                    { id: 'challenge', label: '★★★むず', count: '5曲' },
                    { id: 'drum', label: '🥁ドラム', count: 'GM' },
                  ] as { id: Difficulty; label: string; count: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playSfx('tap');
                      setDifficulty(tab.id);
                      if (tab.id !== 'drum') {
                        const list = BOUNCE_SONGS_BY_DIFFICULTY[tab.id];
                        if (list.length > 0) setSelectedSongId(list[0].id);
                      }
                    }}
                    className={`rounded-xl py-1.5 px-1 border text-center transition-all ${
                      difficulty === tab.id
                        ? tab.id === 'drum'
                          ? 'bg-orange-500 text-white border-orange-300 font-black'
                          : 'bg-indigo-500 text-white border-indigo-300 font-black'
                        : 'bg-slate-800/90 text-slate-300 border-slate-700 font-bold'
                    }`}
                  >
                    <div className="text-[10px] leading-tight">{tab.label}</div>
                    <div className="text-[8.5px] opacity-80">{tab.count}</div>
                  </button>
                ))}
              </div>

              {/* Song List OR Drum Difficulty */}
              {!isDrumMode ? (
                <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-0.5">
                  <div className="text-[10px] text-amber-200/90 font-bold px-1">
                    1ステージ1曲弾き切り！ゆっくり（×0.75）からスタートして1周ごとにテンポUP♪
                  </div>
                  {currentTabSongs.map((s) => {
                    const active = s.id === selectedSong.id;
                    return (
                      <div
                        key={s.id}
                        className={`rounded-xl px-2.5 py-2 border flex items-center justify-between gap-2 transition-all ${
                          active
                            ? 'bg-indigo-600/40 border-amber-300'
                            : 'bg-slate-800/80 border-slate-700/80'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            playSfx('tap');
                            setSelectedSongId(s.id);
                          }}
                          className="text-left flex-1 min-w-0"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black truncate">{s.title}</span>
                            {s.hasBlackKeys && (
                              <span className="px-1 py-0.5 rounded bg-purple-500/35 text-purple-200 text-[8.5px] font-black">
                                黒鍵
                              </span>
                            )}
                          </div>
                          <div className="text-[9.5px] text-slate-300">
                            全 {s.steps.length}音・ゆっくりスタート → テンポUP
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => startGame(s)}
                          className="shrink-0 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-[11px] font-black flex items-center gap-1 active:scale-95"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          弾く
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center space-y-3 text-center">
                  <p className="text-xs text-slate-200 max-w-xs leading-relaxed">
                    黄色い線でつながった玉は同時押し！スマホから本物のドラム音が鳴るよ（PX-S1100はC2〜C3またはC4〜C5で反応）
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 w-full max-w-xs">
                    {(['easy', 'normal', 'hard'] as DrumLevel[]).map((lv) => (
                      <button
                        key={lv}
                        type="button"
                        onClick={() => {
                          playSfx('tap');
                          setDrumLevel(lv);
                        }}
                        className={`rounded-xl py-2 px-1 border text-center transition-all ${
                          drumLevel === lv
                            ? 'bg-rose-500 text-white border-rose-300 font-black shadow-xs'
                            : 'bg-slate-800/90 text-slate-300 border-slate-700 font-bold'
                        }`}
                      >
                        <div className="text-[11px]">{DRUM_LEVEL_CONFIG[lv].label}</div>
                        <div className="text-[8.5px] opacity-85">{DRUM_LEVEL_CONFIG[lv].desc}</div>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => startGame()}
                    className="px-8 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-sm font-black shadow-lg flex items-center gap-2 active:scale-95"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    ドラムスタート！
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Game Over / Finish Overlay */}
          {phase === 'gameover' && (
            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white space-y-3">
              <div className="text-xl font-black text-amber-300">
                {practiceMode ? '🌱 練習おつかれさま！' : '🎉 おつかれさま！'}
              </div>
              {!isDrumMode && (
                <div className="text-xs font-bold text-indigo-200">
                  {selectedSong.title}（{lap}周目・最大テンポ ×{tempoMult.toFixed(2)}）
                </div>
              )}
              <div className="grid grid-cols-3 gap-2 w-full max-w-xs">
                <div className="rounded-xl bg-slate-800/90 p-2">
                  <div className="text-[10px] text-slate-400">スコア</div>
                  <div className="text-base font-black text-amber-300 tabular-nums">
                    {practiceMode ? '---' : score.toLocaleString()}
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
                  onClick={() => startGame()}
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-black flex items-center gap-1.5 active:scale-95"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  もういちど
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('ready')}
                  className="px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-amber-950 text-xs font-black active:scale-95"
                >
                  曲・モード選択
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold active:scale-95"
                >
                  戻る
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Interactive Piano / GM Drum Keyboard */}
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
                    handleKeyInput(isDrumMode ? k.drumMidi : k.midi, 105, true);
                  }}
                  className={`h-full rounded-b-xl flex flex-col items-center justify-end pb-1.5 transition-all font-black border-b-4 ${
                    isDrumMode ? 'text-[9px]' : 'text-xs'
                  } ${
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
                    style={{ backgroundColor: isDrumMode ? k.drumColor : k.color }}
                  />
                  <span className="leading-tight text-center">
                    {isDrumMode ? k.drumLabel : k.solfege}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Black Keys Overlay */}
          {BLACK_KEYS.map((bk) => {
            const state = litKeys[bk.midi];
            return (
              <button
                key={bk.midi}
                type="button"
                aria-label={isDrumMode ? bk.drumLabel : bk.solfege}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleKeyInput(isDrumMode ? bk.drumMidi : bk.midi, 105, true);
                }}
                style={{ left: `calc(${bk.xRatio * 100}% - 4.4%)`, width: '8.8%' }}
                className={`absolute top-1 h-[56%] rounded-b-lg border border-stone-700 z-10 flex items-end justify-center pb-1 font-black transition-all ${
                  isDrumMode ? 'text-[7.5px]' : 'text-[9px]'
                } ${
                  state === 'hit'
                    ? 'bg-emerald-500 text-white scale-95'
                    : state === 'miss'
                      ? 'bg-rose-500 text-white scale-95'
                      : state === 'press'
                        ? 'bg-amber-500 text-stone-950'
                        : 'bg-stone-900 text-stone-200 active:bg-stone-700'
                }`}
              >
                {showBlackLabels ? (isDrumMode ? bk.drumLabel : bk.solfege) : ''}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
