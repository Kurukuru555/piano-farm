import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Gamepad2, Heart, Play, RotateCcw, Trophy, X } from 'lucide-react';
import { playGmDrum } from '../lib/drumSynth';
import { playSfx } from '../lib/sfx';
import { playPreviewTone } from '../lib/soundSynth';

type Difficulty = 'easy' | 'normal' | 'challenge' | 'drum';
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

// Musical GM Drum groove patterns by difficulty level
// 36=Kick(C2), 38=Snare(D2), 39=Clap(D#2), 42=Closed HH(F#2), 46=Open HH(A#2), 41/45/47=Toms, 48=Crash(C3)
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
      // Simple steady 8-beat (Kick / Snare / Closed HH only)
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

interface SongStep {
  midi: number; // 60..72
  beats: number; // beats until next note (1 = quarter, 2 = half, 0.5 = eighth)
}

interface MelodySong {
  title: string;
  steps: SongStep[];
}

// Public-domain classic melodies mapped cleanly to C4(60)..C5(72)
const MELODY_SONGS: Record<'easy' | 'normal' | 'challenge', MelodySong[]> = {
  easy: [
    {
      title: '✨ きらきら星',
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
      title: '🐸 かえるの合唱',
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
      title: '🌷 チューリップ',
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
  ],
  normal: [
    {
      title: '🎶 よろこびの歌',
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
      title: '🎹 聖者の行進',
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
      title: '🎹 メヌエット (ハ長調)',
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
  ],
  challenge: [
    {
      title: '🌹 エリーゼのために',
      steps: [
        { midi: 64, beats: 0.75 }, { midi: 63, beats: 0.75 }, { midi: 64, beats: 0.75 }, { midi: 63, beats: 0.75 },
        { midi: 64, beats: 0.75 }, { midi: 71, beats: 0.75 }, { midi: 62, beats: 0.75 }, { midi: 60, beats: 0.75 },
        { midi: 69, beats: 1.75 },
        { midi: 60, beats: 0.75 }, { midi: 64, beats: 0.75 }, { midi: 69, beats: 0.75 }, { midi: 71, beats: 1.75 },
        { midi: 64, beats: 0.75 }, { midi: 68, beats: 0.75 }, { midi: 71, beats: 0.75 }, { midi: 72, beats: 1.75 },
        { midi: 64, beats: 0.75 }, { midi: 63, beats: 0.75 }, { midi: 64, beats: 0.75 }, { midi: 63, beats: 0.75 },
        { midi: 64, beats: 0.75 }, { midi: 71, beats: 0.75 }, { midi: 62, beats: 0.75 }, { midi: 60, beats: 0.75 },
        { midi: 69, beats: 2.0 },
      ],
    },
    {
      title: '🎻 トルコ行進曲',
      steps: [
        { midi: 71, beats: 0.65 }, { midi: 69, beats: 0.65 }, { midi: 68, beats: 0.65 }, { midi: 69, beats: 0.65 },
        { midi: 72, beats: 1.6 },
        { midi: 62, beats: 0.65 }, { midi: 60, beats: 0.65 }, { midi: 71, beats: 0.65 }, { midi: 60, beats: 0.65 },
        { midi: 64, beats: 1.6 },
        { midi: 65, beats: 0.65 }, { midi: 64, beats: 0.65 }, { midi: 63, beats: 0.65 }, { midi: 64, beats: 0.65 },
        { midi: 71, beats: 0.65 }, { midi: 69, beats: 0.65 }, { midi: 68, beats: 0.65 }, { midi: 69, beats: 0.65 },
        { midi: 72, beats: 1.5 }, { midi: 69, beats: 1.0 }, { midi: 72, beats: 1.0 }, { midi: 67, beats: 1.0 },
        { midi: 69, beats: 1.0 }, { midi: 67, beats: 1.0 }, { midi: 66, beats: 1.0 }, { midi: 64, beats: 2.0 },
      ],
    },
  ],
};

const DIFFICULTY_CONFIG: Record<
  Difficulty,
  { label: string; desc: string; baseSpeed: number; spawnIntervalMs: number; pool: KeyDef[] }
> = {
  easy: {
    label: 'やさしい',
    desc: 'きらきら星ほか・ゆっくり',
    baseSpeed: 120,
    spawnIntervalMs: 820,
    pool: WHITE_KEYS,
  },
  normal: {
    label: 'ふつう',
    desc: 'よろこびの歌ほか',
    baseSpeed: 155,
    spawnIntervalMs: 620,
    pool: WHITE_KEYS,
  },
  challenge: {
    label: 'チャレンジ',
    desc: 'エリーゼ・トルコ行進曲',
    baseSpeed: 175,
    spawnIntervalMs: 560,
    pool: ALL_KEYS,
  },
  drum: {
    label: '🥁 ドラム',
    desc: 'GM配列・同時押し',
    baseSpeed: 145,
    spawnIntervalMs: 650,
    pool: ALL_KEYS,
  },
};

interface Ball {
  id: number;
  stepId: number; // shared by simultaneous notes so we can draw a connecting beam
  midi: number; // Board key midi (60..72) for consistent rendering
  drumMidi: number; // GM drum note (36..48)
  label: string;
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
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [bouncedCount, setBouncedCount] = useState(0);
  const [lives, setLives] = useState(3);
  const [currentSongTitle, setCurrentSongTitle] = useState('');
  const [litKeys, setLitKeys] = useState<Record<number, 'hit' | 'miss' | 'press'>>({});

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ballsRef = useRef<Ball[]>([]);
  const sparksRef = useRef<Spark[]>([]);
  const textsRef = useRef<FloatingText[]>([]);
  const nextBallIdRef = useRef(1);
  const nextStepIdRef = useRef(1);
  const drumStepIndexRef = useRef(0);
  const drumPatternIndexRef = useRef(0);
  const melodySongIdxRef = useRef(0);
  const melodyStepIdxRef = useRef(0);
  const nextSpawnDelayMsRef = useRef(600);
  const lastSpawnMsRef = useRef(0);
  const lastMissMsRef = useRef(0);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const bouncedRef = useRef(0);
  const livesRef = useRef(3);
  const phaseRef = useRef<'ready' | 'playing' | 'gameover'>('ready');
  const difficultyRef = useRef<Difficulty>('easy');
  const drumLevelRef = useRef<DrumLevel>('easy');
  const rewardGivenRef = useRef(false);

  phaseRef.current = phase;
  difficultyRef.current = difficulty;
  drumLevelRef.current = drumLevel;

  const isDrumMode = difficulty === 'drum';

  const flashKey = useCallback((boardMidi: number, kind: 'hit' | 'miss' | 'press') => {
    setLitKeys((prev) => ({ ...prev, [boardMidi]: kind }));
    window.setTimeout(() => {
      setLitKeys((prev) => {
        const next = { ...prev };
        delete next[boardMidi];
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
    drumStepIndexRef.current = 0;
    drumPatternIndexRef.current = 0;
    melodySongIdxRef.current = 0;
    melodyStepIdxRef.current = 0;
    nextSpawnDelayMsRef.current = 500;

    if (difficultyRef.current !== 'drum') {
      const firstSong = MELODY_SONGS[difficultyRef.current][0];
      setCurrentSongTitle(firstSong?.title || '');
    } else {
      setCurrentSongTitle('');
    }

    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setBouncedCount(0);
    setLives(3);
    phaseRef.current = 'playing';
    setPhase('playing');
    playSfx('tap');
  }, []);

  // Maps any incoming MIDI note (real PX-S1100 or onscreen keyboard) to our board C4..C5 (60..72)
  const mapIncomingNoteToBoard = useCallback((rawMidi: number, drumMode: boolean): number => {
    if (drumMode) {
      // Exact GM Drum notes C2(36)..C3(48)
      if (rawMidi >= 36 && rawMidi <= 48) {
        return rawMidi + 24; // 36->60, 38->62, 42->66, 46->70, 48->72
      }
      // GM Crash Cymbal 1 (C#3=49) -> Crash slot (C3=48 -> 72)
      if (rawMidi === 49) return 72;
      // GM Ride Cymbal 1 (D#3=51) -> Open HH slot (A#2=46 -> 70)
      if (rawMidi === 51) return 70;
      // Also allow C4..C5 (60..72) directly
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
        // In Drum Mode, ALWAYS play the smartphone GM drum sound!
        const gmNote = keyDef ? keyDef.drumMidi : 36;
        playGmDrum(gmNote, velocity);
      } else if (fromTouch || !bleConnected) {
        playPreviewTone(mapped, velocity, false);
      }

      if (phaseRef.current !== 'playing') {
        flashKey(mapped, 'press');
        return;
      }

      // Find the lowest unbounced ball matching this key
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
        // Mistouch is NG! Reset combo and lose 1 life (with 200ms debounce)
        flashKey(mapped, 'miss');
        const nowPerf = performance.now();
        if (nowPerf - lastMissMsRef.current > 200) {
          lastMissMsRef.current = nowPerf;
          comboRef.current = 0;
          livesRef.current -= 1;
          setCombo(0);
          setLives(Math.max(0, livesRef.current));
          if (!drumMode) playSfx('error');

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
      const isPerfect = dist <= 28;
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

      // Don't layer SFX over the crisp drum hit in Drum Mode
      if (!drumMode) {
        playSfx(isPerfect ? 'coin' : 'plant');
      }
    },
    [bleConnected, finishGame, flashKey, mapIncomingNoteToBoard]
  );

  // Subscribe to real-time PX-S1100 / BLE-MIDI / Python Bridge notes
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
        // 1. Update physics if playing
        if (phaseRef.current === 'playing') {
          const mode = difficultyRef.current;
          const drumCfg = DRUM_LEVEL_CONFIG[drumLevelRef.current];
          const cfg = DIFFICULTY_CONFIG[mode];
          const baseSpeed = mode === 'drum' ? drumCfg.baseSpeed : cfg.baseSpeed;
          const baseInterval = mode === 'drum' ? drumCfg.spawnIntervalMs : cfg.spawnIntervalMs;
          const speedBoost =
            mode === 'drum'
              ? 1 + Math.min(0.28, bouncedRef.current * 0.004)
              : 1 + Math.min(0.22, bouncedRef.current * 0.003);
          const requiredDelay =
            mode === 'drum'
              ? Math.max(340, baseInterval / speedBoost)
              : Math.max(260, nextSpawnDelayMsRef.current / speedBoost);

          if (now - lastSpawnMsRef.current >= requiredDelay) {
            lastSpawnMsRef.current = now;
            const stepId = nextStepIdRef.current++;

            if (mode === 'drum') {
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
                  vy: baseSpeed * speedBoost,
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
            } else {
              // Play through curated classic melodies in real musical rhythm!
              const playlist = MELODY_SONGS[mode];
              const song = playlist[melodySongIdxRef.current % playlist.length];
              const step = song.steps[melodyStepIdxRef.current % song.steps.length];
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
                vy: baseSpeed * speedBoost,
                bounced: false,
                alpha: 1,
              });

              // Schedule next note according to this note's musical beat duration
              nextSpawnDelayMsRef.current = baseInterval * step.beats;

              melodyStepIdxRef.current += 1;
              if (melodyStepIdxRef.current >= song.steps.length) {
                melodyStepIdxRef.current = 0;
                melodySongIdxRef.current = (melodySongIdxRef.current + 1) % playlist.length;
                const nextSong = playlist[melodySongIdxRef.current];
                setCurrentSongTitle(nextSong.title);
                // Add a pleasant 2-beat breath between songs
                nextSpawnDelayMsRef.current = baseInterval * 2.4;
              }
            }
          }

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

        // Vertical lane guides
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
        ctx.fillStyle =
          difficultyRef.current === 'drum'
            ? 'rgba(251, 191, 36, 0.16)'
            : 'rgba(16, 185, 129, 0.16)';
        ctx.fillRect(0, BOUNCE_TOP_Y, CANVAS_W, BOUNCE_BOTTOM_Y - BOUNCE_TOP_Y);

        // Hit Line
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

        // Draw horizontal glowing beam connecting simultaneous drum balls!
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

        // Draw Balls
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

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-sm flex items-center justify-center p-2.5">
      <div className="w-full max-w-md rounded-3xl bg-amber-50 border-2 border-amber-300 shadow-2xl overflow-hidden flex flex-col max-h-[95dvh]">
        {/* Top Bar */}
        <div
          className={`px-3.5 py-2.5 text-white flex items-center justify-between ${
            isDrumMode
              ? 'bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600'
              : 'bg-gradient-to-r from-indigo-600 to-purple-600'
          }`}
        >
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-amber-200" />
            <div>
              <h2 className="text-sm font-black leading-tight">
                {isDrumMode ? 'ぴあのポン！🥁 GMドラムモード' : 'ぴあのポン！おんぷ玉はねかえし'}
              </h2>
              <div className="text-[10px] text-amber-100">
                {isDrumMode
                  ? '📱 スマホドラム音源（GM配列 C2=キック / D2=スネア / F#2=HH）'
                  : bleConnected
                    ? '🎹 PX-S1100 鍵盤でプレイOK！'
                    : '📱 画面鍵盤タップでプレイ中'}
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
          {phase === 'playing' && !isDrumMode && currentSongTitle && (
            <div className="pointer-events-none absolute top-2 left-2 z-10 px-2.5 py-1 rounded-full bg-slate-900/75 border border-amber-300/50 text-[10px] font-black text-amber-200">
              🎵 演奏中: {currentSongTitle}
            </div>
          )}
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="w-full h-auto block"
          />

          {/* Ready Overlay */}
          {phase === 'ready' && (
            <div className="absolute inset-0 bg-slate-950/78 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white space-y-3">
              <div className="text-lg font-black text-amber-300">
                {isDrumMode
                  ? '🥁 鍵盤でビートを刻もう（GM配列）！'
                  : '落ちてくるおんぷ玉をはねかえそう！'}
              </div>
              <p className="text-xs text-slate-200 max-w-xs leading-relaxed">
                {isDrumMode
                  ? '黄色い線でつながった玉は同時押し！スマホから本物のドラム音が鳴るよ（PX-S1100はC2〜C3またはC4〜C5で反応）'
                  : '玉が緑のラインに来たら、同じ音の鍵盤を弾いてね！ちがう鍵盤や早押し（ミスタッチ）はNGでライフが減るよ🎹✨'}
              </p>

              <div className="grid grid-cols-2 gap-1.5 w-full max-w-xs">
                {(['easy', 'normal', 'challenge', 'drum'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      playSfx('tap');
                      setDifficulty(d);
                    }}
                    className={`rounded-xl p-2 border text-center transition-all ${
                      difficulty === d
                        ? d === 'drum'
                          ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-amber-950 border-amber-200 font-black'
                          : 'bg-amber-400 text-amber-950 border-amber-300 font-black'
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

              {/* Drum Difficulty Selector */}
              {isDrumMode && (
                <div className="grid grid-cols-3 gap-1.5 w-full max-w-xs">
                  {(['easy', 'normal', 'hard'] as DrumLevel[]).map((lv) => (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => {
                        playSfx('tap');
                        setDrumLevel(lv);
                      }}
                      className={`rounded-xl py-1.5 px-1 border text-center transition-all ${
                        drumLevel === lv
                          ? 'bg-rose-500 text-white border-rose-300 font-black shadow-xs'
                          : 'bg-slate-800/90 text-slate-300 border-slate-700 font-bold'
                      }`}
                    >
                      <div className="text-[11px]">{DRUM_LEVEL_CONFIG[lv].label}</div>
                      <div className="text-[8.5px] opacity-85">
                        {DRUM_LEVEL_CONFIG[lv].desc}
                      </div>
                    </button>
                  ))}
                </div>
              )}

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
                  onClick={() => setPhase('ready')}
                  className="px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-amber-950 text-xs font-black active:scale-95"
                >
                  モード変更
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
            const showLabel = difficulty === 'challenge' || isDrumMode;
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
                {showLabel ? (isDrumMode ? bk.drumLabel : bk.solfege) : ''}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
