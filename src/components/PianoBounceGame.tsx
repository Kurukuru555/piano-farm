import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  Gamepad2,
  Heart,
  Infinity as InfinityIcon,
  Play,
  RotateCcw,
  Square,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import {
  BOUNCE_SONGS,
  BOUNCE_SONGS_BY_DIFFICULTY,
  BounceSong,
  SongDifficulty,
} from '../data/bounceSongs';
import { useForcedLandscape } from '../hooks/useForcedLandscape';
import { playAccompanimentBeat, playDrumStick } from '../lib/bounceAccompaniment';
import { playGmDrum } from '../lib/drumSynth';
import {
  ensureGrandPianoLoaded,
  isGrandPianoReady,
  stopGrandPiano,
} from '../lib/grandPiano';
import { playSfx } from '../lib/sfx';
import { playPreviewTone } from '../lib/soundSynth';

type Difficulty = SongDifficulty | 'drum';
type DrumLevel = 'easy' | 'normal' | 'hard';
type HandMode = 'both' | 'right' | 'left';

interface PianoBounceGameProps {
  bleConnected: boolean;
  highScore: number;
  subscribeNoteOn: (listener: (note: number, velocity: number) => void) => () => void;
  sendMidi?: (bytes: number[]) => void;
  onFinishScore: (score: number) => void;
  onClose: () => void;
}

interface KeyDef {
  midi: number;
  solfege: string;
  octTag?: string;
  drumLabel: string;
  drumMidi: number; // GM Drum MIDI note (36..48)
  isBlack: boolean;
  xRatio: number; // 0..1 center X on canvas
  color: string;
  drumColor: string;
}

// 1-Octave board (C4..C5: 8 white keys + 5 black keys) — also used for GM Drum Mode
const WHITE_KEYS_1OCT: KeyDef[] = [
  { midi: 60, drumMidi: 36, solfege: 'ド', octTag: 'C4', drumLabel: 'キック', isBlack: false, xRatio: 0.5 / 8, color: '#ef4444', drumColor: '#ef4444' },
  { midi: 62, drumMidi: 38, solfege: 'レ', drumLabel: 'スネア', isBlack: false, xRatio: 1.5 / 8, color: '#f97316', drumColor: '#f59e0b' },
  { midi: 64, drumMidi: 40, solfege: 'ミ', drumLabel: 'Eスネ', isBlack: false, xRatio: 2.5 / 8, color: '#eab308', drumColor: '#fb923c' },
  { midi: 65, drumMidi: 41, solfege: 'ファ', drumLabel: 'Lタム', isBlack: false, xRatio: 3.5 / 8, color: '#22c55e', drumColor: '#a855f7' },
  { midi: 67, drumMidi: 43, solfege: 'ソ', drumLabel: 'Fタム', isBlack: false, xRatio: 4.5 / 8, color: '#06b6d4', drumColor: '#8b5cf6' },
  { midi: 69, drumMidi: 45, solfege: 'ラ', drumLabel: 'Mタム', isBlack: false, xRatio: 5.5 / 8, color: '#3b82f6', drumColor: '#6366f1' },
  { midi: 71, drumMidi: 47, solfege: 'シ', drumLabel: 'Hタム', isBlack: false, xRatio: 6.5 / 8, color: '#8b5cf6', drumColor: '#3b82f6' },
  { midi: 72, drumMidi: 48, solfege: 'ド', octTag: 'C5', drumLabel: 'クラッシュ', isBlack: false, xRatio: 7.5 / 8, color: '#ec4899', drumColor: '#eab308' },
];

const BLACK_KEYS_1OCT: KeyDef[] = [
  { midi: 61, drumMidi: 37, solfege: 'ド#', drumLabel: 'リム', isBlack: true, xRatio: 1 / 8, color: '#fb7185', drumColor: '#f43f5e' },
  { midi: 63, drumMidi: 39, solfege: 'レ#', drumLabel: 'クラップ', isBlack: true, xRatio: 2 / 8, color: '#fbbf24', drumColor: '#ec4899' },
  { midi: 66, drumMidi: 42, solfege: 'ファ#', drumLabel: 'HH閉', isBlack: true, xRatio: 4 / 8, color: '#34d399', drumColor: '#06b6d4' },
  { midi: 68, drumMidi: 44, solfege: 'ソ#', drumLabel: 'HH踏', isBlack: true, xRatio: 5 / 8, color: '#38bdf8', drumColor: '#0ea5e9' },
  { midi: 70, drumMidi: 46, solfege: 'ラ#', drumLabel: 'HH開', isBlack: true, xRatio: 6 / 8, color: '#a78bfa', drumColor: '#14b8a6' },
];

// 2-Octave board (C4..B5: 14 white keys + 10 black keys) for authentic wider-range melodies
const WHITE_KEYS_2OCT: KeyDef[] = [
  { midi: 60, drumMidi: 36, solfege: 'ド', octTag: 'C4', drumLabel: '', isBlack: false, xRatio: 0.5 / 14, color: '#ef4444', drumColor: '#ef4444' },
  { midi: 62, drumMidi: 38, solfege: 'レ', drumLabel: '', isBlack: false, xRatio: 1.5 / 14, color: '#f97316', drumColor: '#f97316' },
  { midi: 64, drumMidi: 40, solfege: 'ミ', drumLabel: '', isBlack: false, xRatio: 2.5 / 14, color: '#eab308', drumColor: '#eab308' },
  { midi: 65, drumMidi: 41, solfege: 'ファ', drumLabel: '', isBlack: false, xRatio: 3.5 / 14, color: '#22c55e', drumColor: '#22c55e' },
  { midi: 67, drumMidi: 43, solfege: 'ソ', drumLabel: '', isBlack: false, xRatio: 4.5 / 14, color: '#06b6d4', drumColor: '#06b6d4' },
  { midi: 69, drumMidi: 45, solfege: 'ラ', drumLabel: '', isBlack: false, xRatio: 5.5 / 14, color: '#3b82f6', drumColor: '#3b82f6' },
  { midi: 71, drumMidi: 47, solfege: 'シ', drumLabel: '', isBlack: false, xRatio: 6.5 / 14, color: '#8b5cf6', drumColor: '#8b5cf6' },
  { midi: 72, drumMidi: 48, solfege: 'ド', octTag: 'C5', drumLabel: '', isBlack: false, xRatio: 7.5 / 14, color: '#ec4899', drumColor: '#ec4899' },
  { midi: 74, drumMidi: 38, solfege: 'レ', drumLabel: '', isBlack: false, xRatio: 8.5 / 14, color: '#f97316', drumColor: '#f97316' },
  { midi: 76, drumMidi: 40, solfege: 'ミ', drumLabel: '', isBlack: false, xRatio: 9.5 / 14, color: '#eab308', drumColor: '#eab308' },
  { midi: 77, drumMidi: 41, solfege: 'ファ', drumLabel: '', isBlack: false, xRatio: 10.5 / 14, color: '#22c55e', drumColor: '#22c55e' },
  { midi: 79, drumMidi: 43, solfege: 'ソ', drumLabel: '', isBlack: false, xRatio: 11.5 / 14, color: '#06b6d4', drumColor: '#06b6d4' },
  { midi: 81, drumMidi: 45, solfege: 'ラ', drumLabel: '', isBlack: false, xRatio: 12.5 / 14, color: '#3b82f6', drumColor: '#3b82f6' },
  { midi: 83, drumMidi: 47, solfege: 'シ', drumLabel: '', isBlack: false, xRatio: 13.5 / 14, color: '#8b5cf6', drumColor: '#8b5cf6' },
];

const BLACK_KEYS_2OCT: KeyDef[] = [
  { midi: 61, drumMidi: 37, solfege: 'ド#', drumLabel: '', isBlack: true, xRatio: 1 / 14, color: '#fb7185', drumColor: '#fb7185' },
  { midi: 63, drumMidi: 39, solfege: 'レ#', drumLabel: '', isBlack: true, xRatio: 2 / 14, color: '#fbbf24', drumColor: '#fbbf24' },
  { midi: 66, drumMidi: 42, solfege: 'ファ#', drumLabel: '', isBlack: true, xRatio: 4 / 14, color: '#34d399', drumColor: '#34d399' },
  { midi: 68, drumMidi: 44, solfege: 'ソ#', drumLabel: '', isBlack: true, xRatio: 5 / 14, color: '#38bdf8', drumColor: '#38bdf8' },
  { midi: 70, drumMidi: 46, solfege: 'ラ#', drumLabel: '', isBlack: true, xRatio: 6 / 14, color: '#a78bfa', drumColor: '#a78bfa' },
  { midi: 73, drumMidi: 37, solfege: 'ド#', drumLabel: '', isBlack: true, xRatio: 8 / 14, color: '#fb7185', drumColor: '#fb7185' },
  { midi: 75, drumMidi: 39, solfege: 'レ#', drumLabel: '', isBlack: true, xRatio: 9 / 14, color: '#fbbf24', drumColor: '#fbbf24' },
  { midi: 78, drumMidi: 42, solfege: 'ファ#', drumLabel: '', isBlack: true, xRatio: 11 / 14, color: '#34d399', drumColor: '#34d399' },
  { midi: 80, drumMidi: 44, solfege: 'ソ#', drumLabel: '', isBlack: true, xRatio: 12 / 14, color: '#38bdf8', drumColor: '#38bdf8' },
  { midi: 82, drumMidi: 46, solfege: 'ラ#', drumLabel: '', isBlack: true, xRatio: 13 / 14, color: '#a78bfa', drumColor: '#a78bfa' },
];

// 3-Octave board (C3..B5: 21 white keys + 15 black keys) for full two-hand songs!
const OCT3_WHITE_PATTERN: Array<{ offset: number; solfege: string; color: string }> = [
  { offset: 0, solfege: 'ド', color: '#ef4444' },
  { offset: 2, solfege: 'レ', color: '#f97316' },
  { offset: 4, solfege: 'ミ', color: '#eab308' },
  { offset: 5, solfege: 'ファ', color: '#22c55e' },
  { offset: 7, solfege: 'ソ', color: '#06b6d4' },
  { offset: 9, solfege: 'ラ', color: '#3b82f6' },
  { offset: 11, solfege: 'シ', color: '#8b5cf6' },
];

const OCT3_BLACK_PATTERN: Array<{
  offset: number;
  solfege: string;
  afterWhite: number;
  color: string;
}> = [
  { offset: 1, solfege: 'ド#', afterWhite: 1, color: '#fb7185' },
  { offset: 3, solfege: 'レ#', afterWhite: 2, color: '#fbbf24' },
  { offset: 6, solfege: 'ファ#', afterWhite: 4, color: '#34d399' },
  { offset: 8, solfege: 'ソ#', afterWhite: 5, color: '#38bdf8' },
  { offset: 10, solfege: 'シ♭', afterWhite: 6, color: '#a78bfa' },
];

const WHITE_KEYS_3OCT: KeyDef[] = [0, 1, 2].flatMap((octIdx) => {
  const baseMidi = 48 + octIdx * 12;
  const octNum = 3 + octIdx;
  return OCT3_WHITE_PATTERN.map((p, wIdx) => ({
    midi: baseMidi + p.offset,
    drumMidi: 36,
    solfege: p.solfege,
    octTag: p.offset === 0 ? `C${octNum}` : undefined,
    drumLabel: '',
    isBlack: false,
    xRatio: (octIdx * 7 + wIdx + 0.5) / 21,
    color: p.color,
    drumColor: p.color,
  }));
});

const BLACK_KEYS_3OCT: KeyDef[] = [0, 1, 2].flatMap((octIdx) => {
  const baseMidi = 48 + octIdx * 12;
  return OCT3_BLACK_PATTERN.map((p) => ({
    midi: baseMidi + p.offset,
    drumMidi: 37,
    solfege: p.solfege,
    drumLabel: '',
    isBlack: true,
    xRatio: (octIdx * 7 + p.afterWhite) / 21,
    color: p.color,
    drumColor: p.color,
  }));
});

const KEY_BY_MIDI_1OCT = new Map<number, KeyDef>(
  [...WHITE_KEYS_1OCT, ...BLACK_KEYS_1OCT].map((k) => [k.midi, k])
);
const KEY_BY_MIDI_2OCT = new Map<number, KeyDef>(
  [...WHITE_KEYS_2OCT, ...BLACK_KEYS_2OCT].map((k) => [k.midi, k])
);
const KEY_BY_MIDI_3OCT = new Map<number, KeyDef>(
  [...WHITE_KEYS_3OCT, ...BLACK_KEYS_3OCT].map((k) => [k.midi, k])
);
const KEY_BY_DRUM_MIDI = new Map<number, KeyDef>(
  [...WHITE_KEYS_1OCT, ...BLACK_KEYS_1OCT].map((k) => [k.drumMidi, k])
);

interface BoardLayout {
  whiteKeys: KeyDef[];
  blackKeys: KeyDef[];
  keyByMidi: Map<number, KeyDef>;
  blackWidthRatio: number;
  minMidi: number;
  maxMidi: number;
}

const PC_META: Record<number, { isBlack: boolean; solfege: string; color: string }> = {
  0: { isBlack: false, solfege: 'ド', color: '#ef4444' },
  1: { isBlack: true, solfege: 'ド#', color: '#fb7185' },
  2: { isBlack: false, solfege: 'レ', color: '#f97316' },
  3: { isBlack: true, solfege: 'レ#', color: '#fbbf24' },
  4: { isBlack: false, solfege: 'ミ', color: '#eab308' },
  5: { isBlack: false, solfege: 'ファ', color: '#22c55e' },
  6: { isBlack: true, solfege: 'ファ#', color: '#34d399' },
  7: { isBlack: false, solfege: 'ソ', color: '#06b6d4' },
  8: { isBlack: true, solfege: 'ソ#', color: '#38bdf8' },
  9: { isBlack: false, solfege: 'ラ', color: '#3b82f6' },
  10: { isBlack: true, solfege: 'シ♭', color: '#a78bfa' },
  11: { isBlack: false, solfege: 'シ', color: '#8b5cf6' },
};

function buildCustomBoardLayout(minMidi: number, maxMidi: number): BoardLayout {
  const whiteMidis: number[] = [];
  for (let m = minMidi; m <= maxMidi; m++) {
    if (!PC_META[((m % 12) + 12) % 12].isBlack) whiteMidis.push(m);
  }
  const nWhite = Math.max(1, whiteMidis.length);
  const whiteKeys: KeyDef[] = whiteMidis.map((m, idx) => {
    const pc = ((m % 12) + 12) % 12;
    const meta = PC_META[pc];
    const oct = Math.floor(m / 12) - 1;
    return {
      midi: m,
      drumMidi: 36,
      solfege: meta.solfege,
      octTag: pc === 0 ? `C${oct}` : undefined,
      drumLabel: '',
      isBlack: false,
      xRatio: (idx + 0.5) / nWhite,
      color: meta.color,
      drumColor: meta.color,
    };
  });

  const blackKeys: KeyDef[] = [];
  for (let m = minMidi; m <= maxMidi; m++) {
    const pc = ((m % 12) + 12) % 12;
    const meta = PC_META[pc];
    if (!meta.isBlack) continue;
    const leftWhiteIdx = whiteMidis.findIndex((wm) => wm === m - 1);
    if (leftWhiteIdx < 0) continue;
    blackKeys.push({
      midi: m,
      drumMidi: 37,
      solfege: meta.solfege,
      drumLabel: '',
      isBlack: true,
      xRatio: (leftWhiteIdx + 1) / nWhite,
      color: meta.color,
      drumColor: meta.color,
    });
  }

  const keyByMidi = new Map<number, KeyDef>([...whiteKeys, ...blackKeys].map((k) => [k.midi, k]));
  const blackWidthRatio = Math.max(0.03, Math.min(0.088, 0.72 / nWhite));
  return { whiteKeys, blackKeys, keyByMidi, blackWidthRatio, minMidi, maxMidi };
}

function getBoardLayout(song: BounceSong, drumMode: boolean): BoardLayout {
  if (drumMode) {
    return {
      whiteKeys: WHITE_KEYS_1OCT,
      blackKeys: BLACK_KEYS_1OCT,
      keyByMidi: KEY_BY_MIDI_1OCT,
      blackWidthRatio: 0.088,
      minMidi: 60,
      maxMidi: 72,
    };
  }
  if (song.customRange) {
    return buildCustomBoardLayout(song.customRange[0], song.customRange[1]);
  }
  const oct = getSongOctaves(song, false);
  if (oct === 3) {
    return {
      whiteKeys: WHITE_KEYS_3OCT,
      blackKeys: BLACK_KEYS_3OCT,
      keyByMidi: KEY_BY_MIDI_3OCT,
      blackWidthRatio: 0.035,
      minMidi: 48,
      maxMidi: 83,
    };
  }
  if (oct === 2) {
    return {
      whiteKeys: WHITE_KEYS_2OCT,
      blackKeys: BLACK_KEYS_2OCT,
      keyByMidi: KEY_BY_MIDI_2OCT,
      blackWidthRatio: 0.052,
      minMidi: 60,
      maxMidi: 83,
    };
  }
  return {
    whiteKeys: WHITE_KEYS_1OCT,
    blackKeys: BLACK_KEYS_1OCT,
    keyByMidi: KEY_BY_MIDI_1OCT,
    blackWidthRatio: 0.088,
    minMidi: 60,
    maxMidi: 72,
  };
}

function getSongOctaves(song: BounceSong, drumMode: boolean): 1 | 2 | 3 {
  if (drumMode) return 1;
  if (song.boardOctaves) return song.boardOctaves;
  return song.twoOctaves ? 2 : 1;
}

function getStepNotesForHand(
  step: { midi: number | number[]; rh?: number[]; lh?: number[] },
  hand: HandMode
): number[] {
  if (hand === 'right' && step.rh) return step.rh;
  if (hand === 'left' && step.lh) return step.lh;
  return Array.isArray(step.midi) ? step.midi : [step.midi];
}

function getStepNotesWithFingers(
  step: {
    midi: number | number[];
    rh?: number[];
    lh?: number[];
    rhFingers?: number[];
    lhFingers?: number[];
  },
  hand: HandMode
): Array<{ midi: number; finger?: number }> {
  if (hand === 'right' && step.rh) {
    return step.rh.map((m, i) => ({ midi: m, finger: step.rhFingers?.[i] }));
  }
  if (hand === 'left' && step.lh) {
    return step.lh.map((m, i) => ({ midi: m, finger: step.lhFingers?.[i] }));
  }
  if (step.rh || step.lh) {
    const out: Array<{ midi: number; finger?: number }> = [];
    (step.lh || []).forEach((m, i) => out.push({ midi: m, finger: step.lhFingers?.[i] }));
    (step.rh || []).forEach((m, i) => out.push({ midi: m, finger: step.rhFingers?.[i] }));
    return out;
  }
  const list = Array.isArray(step.midi) ? step.midi : [step.midi];
  return list.map((m) => ({ midi: m }));
}

const START_TEMPO_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 0.6, label: '×0.60' },
  { value: 0.75, label: '×0.75' },
  { value: 0.9, label: '×0.90' },
  { value: 1.05, label: '×1.05' },
  { value: 1.2, label: '×1.20' },
];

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

function getLapTempoMult(startTempo: number, lap: number): number {
  return Math.min(2.2, Number((startTempo + (lap - 1) * 0.15).toFixed(2)));
}

interface Ball {
  id: number;
  stepId: number;
  midi: number;
  drumMidi: number;
  isBlack: boolean;
  finger?: number; // 1..5 piano fingering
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

const DEFAULT_CANVAS_W = 760;
const DEFAULT_CANVAS_H = 220;

export const PianoBounceGame: React.FC<PianoBounceGameProps> = ({
  bleConnected,
  highScore,
  subscribeNoteOn,
  sendMidi,
  onFinishScore,
  onClose,
}) => {
  const { shellStyle } = useForcedLandscape();
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [drumLevel, setDrumLevel] = useState<DrumLevel>('easy');
  const [selectedSongId, setSelectedSongId] = useState<string>(BOUNCE_SONGS[0].id);
  const [practiceMode, setPracticeMode] = useState(false);
  const [startTempo, setStartTempo] = useState<number>(0.75);
  const [accompanimentOn, setAccompanimentOn] = useState<boolean>(true);
  const [assistOn, setAssistOn] = useState<boolean>(true);
  const [handMode, setHandMode] = useState<HandMode>('both');
  const [countInNum, setCountInNum] = useState<number | null>(null);
  const [playingDemoSongId, setPlayingDemoSongId] = useState<string | null>(null);
  const [nextAssistMidis, setNextAssistMidis] = useState<number[]>([]);
  const [nextAssistFingers, setNextAssistFingers] = useState<Record<number, number>>({});

  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [bouncedCount, setBouncedCount] = useState(0);
  const [lives, setLives] = useState(3);
  const [lap, setLap] = useState(1);
  const [songStepProgress, setSongStepProgress] = useState(0);
  const [lapBanner, setLapBanner] = useState<string | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [litKeys, setLitKeys] = useState<Record<number, 'hit' | 'miss' | 'press'>>({});

  const selectedSong = useMemo<BounceSong>(
    () => BOUNCE_SONGS.find((s) => s.id === selectedSongId) || BOUNCE_SONGS[0],
    [selectedSongId]
  );

  const isDrumMode = difficulty === 'drum';
  const boardOctaves = getSongOctaves(selectedSong, isDrumMode);
  const boardLayout = useMemo(
    () => getBoardLayout(selectedSong, isDrumMode),
    [selectedSong, isDrumMode]
  );
  const useTwoOctaves = boardOctaves >= 2;
  const tempoMult = getLapTempoMult(startTempo, lap);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasSizeRef = useRef<{ w: number; h: number }>({
    w: DEFAULT_CANVAS_W,
    h: DEFAULT_CANVAS_H,
  });
  const ballsRef = useRef<Ball[]>([]);
  const sparksRef = useRef<Spark[]>([]);
  const textsRef = useRef<FloatingText[]>([]);
  const phaseRef = useRef(phase);
  const difficultyRef = useRef(difficulty);
  const drumLevelRef = useRef(drumLevel);
  const songRef = useRef<BounceSong>(selectedSong);
  const practiceModeRef = useRef(practiceMode);
  const startTempoRef = useRef(startTempo);
  const accompanimentOnRef = useRef(accompanimentOn);
  const assistOnRef = useRef(assistOn);
  const handModeRef = useRef<HandMode>(handMode);
  const lastAssistKeyRef = useRef('');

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

  // Beat-locked drumstick count-in & accompaniment clock
  const lapNeedsInitRef = useRef(false);
  const lapHitZeroMsRef = useRef(0);
  const lapBeatMsRef = useRef(700);
  const countInFiredRef = useRef(0); // 0..4
  const accompBeatIdxRef = useRef(0);
  const nextBallSpawnAtMsRef = useRef(0);

  // Demo playback refs
  const demoTokenRef = useRef(0);
  const demoTimersRef = useRef<number[]>([]);
  const demoActiveNotesRef = useRef<Set<number>>(new Set());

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
  useEffect(() => {
    startTempoRef.current = startTempo;
  }, [startTempo]);
  useEffect(() => {
    accompanimentOnRef.current = accompanimentOn;
  }, [accompanimentOn]);
  useEffect(() => {
    assistOnRef.current = assistOn;
    if (!assistOn) {
      lastAssistKeyRef.current = '';
      setNextAssistMidis([]);
    }
  }, [assistOn]);
  useEffect(() => {
    handModeRef.current = handMode;
  }, [handMode]);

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
    setCountInNum(null);
    lastAssistKeyRef.current = '';
    setNextAssistMidis([]);
    if (!practiceModeRef.current && !rewardGivenRef.current && scoreRef.current > 0) {
      rewardGivenRef.current = true;
      onFinishScore(scoreRef.current);
    }
  }, [onFinishScore]);

  const stopDemo = useCallback(() => {
    demoTokenRef.current += 1;
    for (const id of demoTimersRef.current) {
      window.clearTimeout(id);
    }
    demoTimersRef.current = [];
    if (sendMidi) {
      for (const n of demoActiveNotesRef.current) {
        sendMidi([0x80, n, 0]);
      }
    }
    demoActiveNotesRef.current.clear();
    stopGrandPiano();
    setPlayingDemoSongId(null);
  }, [sendMidi]);

  useEffect(() => {
    return () => {
      stopDemo();
    };
  }, [stopDemo]);

  const toggleDemo = useCallback(
    async (song: BounceSong) => {
      if (playingDemoSongId === song.id) {
        stopDemo();
        return;
      }

      stopDemo();
      setSelectedSongId(song.id);
      songRef.current = song;

      const token = ++demoTokenRef.current;

      if (!sendMidi && !isGrandPianoReady()) {
        setAudioLoading(true);
        await ensureGrandPianoLoaded(8000);
        setAudioLoading(false);
        if (token !== demoTokenRef.current) return;
      }

      setPlayingDemoSongId(song.id);
      const beatMs = Math.max(220, song.baseBeatMs / startTempoRef.current);

      // Schedule melody notes + live keyboard highlights (respects Right/Left/Both for Master scores)
      const activeHand: HandMode = song.difficulty === 'master' ? handModeRef.current : 'both';
      let cursorMs = 120;
      let totalBeats = 0;
      for (const step of song.steps) {
        const stepStartMs = cursorMs;
        const stepDurMs = Math.max(80, beatMs * step.beats * 0.9);
        const midiList = getStepNotesForHand(step, activeHand);
        const oppList =
          song.difficulty === 'master' && accompanimentOnRef.current && activeHand !== 'both'
            ? activeHand === 'right'
              ? step.lh || []
              : step.rh || []
            : [];

        if (midiList.length > 0 || oppList.length > 0) {
          const tOn = window.setTimeout(() => {
            if (token !== demoTokenRef.current) return;
            for (const m of midiList) {
              flashKey(m, 'hit');
              if (sendMidi) {
                demoActiveNotesRef.current.add(m);
                sendMidi([0x90, m, 90]);
              } else {
                playPreviewTone(m, 90, false);
              }
            }
            // Authentic opposite-hand piano accompaniment from the Mutopia score!
            for (const m of oppList) {
              if (sendMidi) {
                demoActiveNotesRef.current.add(m);
                sendMidi([0x90, m, 58]);
              } else {
                playPreviewTone(m, 58, false);
              }
            }
          }, stepStartMs);
          demoTimersRef.current.push(tOn);

          if (sendMidi) {
            const tOff = window.setTimeout(() => {
              if (token !== demoTokenRef.current) return;
              for (const m of [...midiList, ...oppList]) {
                demoActiveNotesRef.current.delete(m);
                sendMidi([0x80, m, 0]);
              }
            }, stepStartMs + stepDurMs);
            demoTimersRef.current.push(tOff);
          }
        }

        cursorMs += beatMs * step.beats;
        totalBeats += step.beats;
      }

      // Schedule synthetic chord accompaniment for non-Master melody songs
      if (accompanimentOnRef.current && song.difficulty !== 'master') {
        const beatCount = Math.ceil(totalBeats);
        for (let b = 0; b < beatCount; b++) {
          const tAcc = window.setTimeout(() => {
            if (token !== demoTokenRef.current) return;
            playAccompanimentBeat(song.id, b, beatMs / 1000);
          }, 120 + b * beatMs);
          demoTimersRef.current.push(tAcc);
        }
      }

      const tEnd = window.setTimeout(() => {
        if (token !== demoTokenRef.current) return;
        stopDemo();
      }, cursorMs + 450);
      demoTimersRef.current.push(tEnd);
    },
    [flashKey, playingDemoSongId, sendMidi, stopDemo]
  );

  const startGame = useCallback(
    async (overrideSong?: BounceSong) => {
      stopDemo();
      if (overrideSong) {
        setSelectedSongId(overrideSong.id);
        songRef.current = overrideSong;
      }

      // Wait for Grand Piano samples to finish loading before starting when using smartphone audio
      const isDrum = difficultyRef.current === 'drum';
      if (!isDrum && !bleConnected && !isGrandPianoReady()) {
        setAudioLoading(true);
        await ensureGrandPianoLoaded(8000);
        setAudioLoading(false);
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
    lapNeedsInitRef.current = true;
    countInFiredRef.current = 0;
    accompBeatIdxRef.current = 0;

    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setBouncedCount(0);
    setLives(3);
    setLap(1);
    setSongStepProgress(0);
    setLapBanner(null);
    setCountInNum(null);
    phaseRef.current = 'playing';
    setPhase('playing');
    playSfx('tap');
  }, [bleConnected, stopDemo]);

  const mapIncomingNoteToBoard = useCallback(
    (rawMidi: number, drumMode: boolean, layout: BoardLayout): number => {
      if (drumMode) {
        if (rawMidi >= 36 && rawMidi <= 48) return rawMidi + 24;
        if (rawMidi === 49) return 72;
        if (rawMidi === 51) return 70;
        if (rawMidi >= 60 && rawMidi <= 72) return rawMidi;
        const pc = ((rawMidi % 12) + 12) % 12;
        return 60 + pc;
      }

      if (rawMidi >= layout.minMidi && rawMidi <= layout.maxMidi) return rawMidi;
      let m = rawMidi;
      while (m < layout.minMidi) m += 12;
      while (m > layout.maxMidi) m -= 12;
      return m;
    },
    []
  );

  const handleKeyInput = useCallback(
    (rawMidi: number, velocity: number, fromTouch: boolean) => {
      const drumMode = difficultyRef.current === 'drum';
      const layout = getBoardLayout(songRef.current, drumMode);
      const octaves = getSongOctaves(songRef.current, drumMode);
      const mapped = mapIncomingNoteToBoard(rawMidi, drumMode, layout);
      const keyDef = layout.keyByMidi.get(mapped);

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

      const { w: cw, h: ch } = canvasSizeRef.current;
      const hitLineY = ch * 0.84;
      const bounceTopY = ch * 0.58;
      const bounceBottomY = ch * 0.97;

      const candidates = ballsRef.current
        .filter((b) => {
          if (b.bounced) return false;
          if (b.y < bounceTopY || b.y > bounceBottomY) return false;
          if (b.midi === mapped) return true;
          if (
            !drumMode &&
            octaves === 1 &&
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

          const kx = (keyDef ? keyDef.xRatio : 0.5) * cw;
          if (practiceModeRef.current) {
            textsRef.current.push({
              x: kx,
              y: hitLineY - 12,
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
              y: hitLineY - 12,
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

      const dist = Math.abs(target.y - hitLineY);
      const isPerfect = dist <= Math.max(18, ch * 0.11);
      target.bounced = true;
      const hScale = ch / 300;
      target.vy = (isPerfect ? -520 : -430) * hScale;
      target.vx = (Math.random() - 0.5) * 190;

      comboRef.current += 1;
      if (comboRef.current > maxComboRef.current) {
        maxComboRef.current = comboRef.current;
      }
      bouncedRef.current += 1;

      if (!practiceModeRef.current) {
        const basePts = isPerfect ? 150 : 100;
        const comboBonus = Math.min(200, comboRef.current * 10);
        const tempoBonus = Math.round(
          (basePts + comboBonus) * getLapTempoMult(startTempoRef.current, lapRef.current)
        );
        scoreRef.current += tempoBonus;
        setScore(scoreRef.current);
      }

      setCombo(comboRef.current);
      setMaxCombo(maxComboRef.current);
      setBouncedCount(bouncedRef.current);
      flashKey(target.midi, 'hit');

      const px = target.x * cw;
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

      if (canvas && ctx) {
        // Dynamically match backing store to actual CSS size * devicePixelRatio for razor-sharp Retina rendering
        const cssW = Math.max(200, Math.round(canvas.clientWidth || DEFAULT_CANVAS_W));
        const cssH = Math.max(120, Math.round(canvas.clientHeight || DEFAULT_CANVAS_H));
        const dpr = Math.min(window.devicePixelRatio || 1, 3);
        const targetBufW = Math.round(cssW * dpr);
        const targetBufH = Math.round(cssH * dpr);
        if (canvas.width !== targetBufW || canvas.height !== targetBufH) {
          canvas.width = targetBufW;
          canvas.height = targetBufH;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        canvasSizeRef.current = { w: cssW, h: cssH };

        const cw = cssW;
        const ch = cssH;
        const hScale = ch / 300;
        const hitLineY = ch * 0.84;
        const bounceTopY = ch * 0.58;
        const bounceBottomY = ch * 0.97;

        const mode = difficultyRef.current;
        const liveLayout = getBoardLayout(songRef.current, mode === 'drum');

        if (phaseRef.current === 'playing') {
          const drumCfg = DRUM_LEVEL_CONFIG[drumLevelRef.current];
          const song = songRef.current;
          const currentTempo = getLapTempoMult(startTempoRef.current, lapRef.current);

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
                  isBlack: kDef.isBlack,
                  label: kDef.drumLabel,
                  color: kDef.drumColor,
                  x: kDef.xRatio,
                  y: -18,
                  vx: 0,
                  vy: drumCfg.baseSpeed * speedBoost * hScale,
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
            if (lapPauseUntilRef.current > 0) {
              if (now >= lapPauseUntilRef.current) {
                lapPauseUntilRef.current = 0;
                setLapBanner(null);
                lapNeedsInitRef.current = true;
              }
            } else {
              // Initialize beat-locked 4-count drumstick + accompaniment clock for this lap
              if (lapNeedsInitRef.current) {
                lapNeedsInitRef.current = false;
                const beatMs = Math.max(220, song.baseBeatMs / currentTempo);
                const vy = Math.max(40, song.baseFallSpeed * currentTempo * hScale);
                const fallTimeMs = ((hitLineY + 18) / vy) * 1000;
                const leadMs = Math.max(4 * beatMs, fallTimeMs + 120);
                lapBeatMsRef.current = beatMs;
                lapHitZeroMsRef.current = now + leadMs;
                nextBallSpawnAtMsRef.current = lapHitZeroMsRef.current - fallTimeMs;
                countInFiredRef.current = 0;
                accompBeatIdxRef.current = 0;
              }

              const beatMs = lapBeatMsRef.current;
              const hitZeroMs = lapHitZeroMsRef.current;

              // 1. Fire 4 wooden drumstick count-in clicks ("1, 2, 3, 4") right before Beat 0
              if (countInFiredRef.current < 4) {
                const nextClickIndex = countInFiredRef.current; // 0..3
                const clickAtMs = hitZeroMs - (4 - nextClickIndex) * beatMs;
                if (now >= clickAtMs) {
                  playDrumStick(nextClickIndex === 0);
                  countInFiredRef.current = nextClickIndex + 1;
                  setCountInNum(nextClickIndex + 1);
                }
              } else if (now >= hitZeroMs) {
                setCountInNum((prev) => (prev !== null ? null : prev));
              }

              // 2. Fire beat-locked song accompaniment if enabled (non-Master songs; Master uses real opposite hand!)
              if (accompanimentOnRef.current && song.difficulty !== 'master' && now >= hitZeroMs) {
                const targetBeatAt = hitZeroMs + accompBeatIdxRef.current * beatMs;
                if (now >= targetBeatAt) {
                  playAccompanimentBeat(song.id, accompBeatIdxRef.current, beatMs / 1000);
                  accompBeatIdxRef.current += 1;
                }
              }

              // 3. Spawn melody notes on exact musical schedule
              if (awaitingLapEndRef.current) {
                const anyRemaining = ballsRef.current.some((b) => !b.bounced);
                if (!anyRemaining) {
                  awaitingLapEndRef.current = false;
                  const finishedLap = lapRef.current;
                  const nextLap = finishedLap + 1;
                  const nextTempo = getLapTempoMult(startTempoRef.current, nextLap);
                  lapRef.current = nextLap;
                  melodyStepIdxRef.current = 0;
                  setLap(nextLap);
                  setSongStepProgress(0);
                  setCountInNum(null);
                  setLapBanner(
                    `🎉 ${finishedLap}周クリア！次はテンポUP（×${nextTempo.toFixed(2)}）`
                  );
                  playSfx('harvest');
                  lapPauseUntilRef.current = now + 2100;
                }
              } else if (now >= nextBallSpawnAtMsRef.current) {
                const stepId = nextStepIdRef.current++;
                const step = song.steps[melodyStepIdxRef.current];
                if (step) {
                  const keyMap = liveLayout.keyByMidi;
                  const activeHand: HandMode =
                    song.difficulty === 'master' ? handModeRef.current : 'both';
                  const entries = getStepNotesWithFingers(step, activeHand);
                  for (const entry of entries) {
                    const chosen = keyMap.get(entry.midi) || liveLayout.whiteKeys[0];
                    ballsRef.current.push({
                      id: nextBallIdRef.current++,
                      stepId,
                      midi: chosen.midi,
                      drumMidi: chosen.drumMidi,
                      isBlack: chosen.isBlack,
                      finger: entry.finger,
                      label: chosen.solfege,
                      color: chosen.color,
                      x: chosen.xRatio,
                      y: -18,
                      vx: 0,
                      vy: song.baseFallSpeed * currentTempo * hScale,
                      bounced: false,
                      alpha: 1,
                    });
                  }

                  // For Master single-hand practice with Accompaniment ON, play the real opposite hand right as it arrives!
                  if (
                    song.difficulty === 'master' &&
                    accompanimentOnRef.current &&
                    activeHand !== 'both'
                  ) {
                    const oppNotes = activeHand === 'right' ? step.lh || [] : step.rh || [];
                    if (oppNotes.length > 0) {
                      const vyNow = Math.max(40, song.baseFallSpeed * currentTempo * hScale);
                      const arriveMs = ((hitLineY + 18) / vyNow) * 1000;
                      const tid = window.setTimeout(() => {
                        if (phaseRef.current !== 'playing') return;
                        for (const m of oppNotes) {
                          playPreviewTone(m, 58, false);
                        }
                      }, arriveMs);
                      demoTimersRef.current.push(tid);
                    }
                  }

                  melodyStepIdxRef.current += 1;
                  setSongStepProgress(melodyStepIdxRef.current);

                  if (melodyStepIdxRef.current >= song.steps.length) {
                    awaitingLapEndRef.current = true;
                  } else {
                    // Preserve exact 16th-note / triplet rhythm without 180ms floor distortion!
                    nextBallSpawnAtMsRef.current += Math.max(40, beatMs * step.beats);
                  }
                }
              }
            }
          }

          // Update balls
          const nextBalls: Ball[] = [];
          for (const b of ballsRef.current) {
            if (b.bounced) {
              b.x += (b.vx * dt) / cw;
              b.y += b.vy * dt;
              b.vy += 420 * hScale * dt;
              b.alpha -= dt * 1.45;
              if (b.alpha > 0.05 && b.y > -60) {
                nextBalls.push(b);
              }
            } else {
              b.y += b.vy * dt;
              if (b.y > ch + 18) {
                comboRef.current = 0;
                setCombo(0);
                if (practiceModeRef.current) {
                  textsRef.current.push({
                    x: b.x * cw,
                    y: ch - 18,
                    text: 'パス',
                    color: '#94a3b8',
                    life: 0.75,
                  });
                } else {
                  livesRef.current -= 1;
                  setLives(Math.max(0, livesRef.current));
                  playSfx('error');
                  textsRef.current.push({
                    x: b.x * cw,
                    y: ch - 18,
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

          // Update next-key assist highlight (lowest unbounced ball's chord/step)
          if (assistOnRef.current) {
            let lowestBall: Ball | null = null;
            for (const b of nextBalls) {
              if (!b.bounced && (!lowestBall || b.y > lowestBall.y)) {
                lowestBall = b;
              }
            }
            const stepBalls = lowestBall
              ? nextBalls.filter((b) => !b.bounced && b.stepId === lowestBall!.stepId)
              : [];
            const midis = stepBalls.map((b) => b.midi).sort((a, b) => a - b);
            const keyStr = midis.join(',');
            if (keyStr !== lastAssistKeyRef.current) {
              lastAssistKeyRef.current = keyStr;
              setNextAssistMidis(midis);
              const fMap: Record<number, number> = {};
              for (const b of stepBalls) {
                if (b.finger) fMap[b.midi] = b.finger;
              }
              setNextAssistFingers(fMap);
            }
          }
        }

        // Sparks & floating texts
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

        // Background
        const bgGrad = ctx.createLinearGradient(0, 0, 0, ch);
        if (mode === 'drum') {
          bgGrad.addColorStop(0, '#0f172a');
          bgGrad.addColorStop(0.7, '#3b0764');
          bgGrad.addColorStop(1, '#7c2d12');
        } else {
          bgGrad.addColorStop(0, '#1e1b4b');
          bgGrad.addColorStop(0.7, '#312e81');
          bgGrad.addColorStop(1, '#064e3b');
        }
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, cw, ch);

        // Translucent Piano-Roll Key Lane Extensions (fades smoothly from keyboard up to top)
        const laneCount = liveLayout.whiteKeys.length;
        const laneWForKeys = cw / laneCount;

        // 1) White-key translucent vertical bands (brighter near keys, fading at top)
        const whiteLaneGrad = ctx.createLinearGradient(0, 0, 0, ch);
        whiteLaneGrad.addColorStop(0, 'rgba(255, 255, 255, 0.015)');
        whiteLaneGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.055)');
        whiteLaneGrad.addColorStop(1, 'rgba(255, 255, 255, 0.16)');
        for (let i = 0; i < laneCount; i++) {
          const lx = laneWForKeys * i;
          ctx.fillStyle = whiteLaneGrad;
          ctx.fillRect(lx + 0.5, 0, laneWForKeys - 1, ch);
        }

        // Crisp vertical white-key divider lines (fading upward)
        const dividerGrad = ctx.createLinearGradient(0, 0, 0, ch);
        dividerGrad.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
        dividerGrad.addColorStop(0.6, 'rgba(255, 255, 255, 0.14)');
        dividerGrad.addColorStop(1, 'rgba(255, 255, 255, 0.30)');
        ctx.strokeStyle = dividerGrad;
        ctx.lineWidth = 1;
        for (let i = 1; i < laneCount; i++) {
          const lx = laneWForKeys * i;
          ctx.beginPath();
          ctx.moveTo(lx, 0);
          ctx.lineTo(lx, ch);
          ctx.stroke();
        }

        // 2) Black-key translucent vertical bands aligned 1:1 with each black key below!
        const blackList = liveLayout.blackKeys;
        const blackLaneW = cw * liveLayout.blackWidthRatio;
        const blackLaneGrad = ctx.createLinearGradient(0, 0, 0, ch);
        blackLaneGrad.addColorStop(0, 'rgba(0, 0, 0, 0.12)');
        blackLaneGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
        blackLaneGrad.addColorStop(1, 'rgba(0, 0, 0, 0.54)');
        const blackEdgeGrad = ctx.createLinearGradient(0, 0, 0, ch);
        blackEdgeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.03)');
        blackEdgeGrad.addColorStop(1, 'rgba(255, 255, 255, 0.18)');
        for (const bk of blackList) {
          const bx = bk.xRatio * cw - blackLaneW / 2;
          ctx.fillStyle = blackLaneGrad;
          ctx.fillRect(bx, 0, blackLaneW, ch);
          ctx.strokeStyle = blackEdgeGrad;
          ctx.lineWidth = 0.75;
          ctx.strokeRect(bx, 0, blackLaneW, ch);
        }

        // Subtle gold octave divider lines at every C boundary
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
        ctx.lineWidth = 1.5;
        liveLayout.whiteKeys.forEach((wk, idx) => {
          if (idx > 0 && wk.midi % 12 === 0) {
            const cx = laneWForKeys * idx;
            ctx.beginPath();
            ctx.moveTo(cx, 0);
            ctx.lineTo(cx, ch);
            ctx.stroke();
          }
        });

        // Bounce zone
        ctx.fillStyle =
          mode === 'drum' ? 'rgba(251, 191, 36, 0.16)' : 'rgba(16, 185, 129, 0.16)';
        ctx.fillRect(0, bounceTopY, cw, bounceBottomY - bounceTopY);

        ctx.save();
        ctx.strokeStyle = mode === 'drum' ? '#fbbf24' : '#34d399';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(0, hitLineY);
        ctx.lineTo(cw, hitLineY);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(
          mode === 'drum'
            ? '▼ 同時押しOK！ここでビートを刻もう！'
            : '▼ ここで鍵盤を弾いてはねかえす！',
          cw - 10,
          hitLineY - 6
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
            const xs = group.map((g) => g.x * cw);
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

        // Balls (perfectly circular & HiDPI sharp!)
        const laneW = cw / laneCount;
        const baseR = Math.min(20, Math.max(13, laneW * 0.38));
        for (const b of ballsRef.current) {
          const px = b.x * cw;
          const py = b.y;
          const inZone = !b.bounced && py >= bounceTopY && py <= bounceBottomY;
          const radius = b.bounced ? baseR : inZone ? baseR + 2.5 : baseR;

          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, b.alpha));

          if (inZone) {
            ctx.beginPath();
            ctx.arc(px, py, radius + (b.isBlack ? 7 : 4.5), 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(253, 224, 71, 0.38)';
            ctx.fill();
          }

          if (b.isBlack) {
            // Black-key ball: unmistakable thick black circle + crisp outer white rim + colored inner ring!
            ctx.beginPath();
            ctx.arc(px, py, radius + 3.2, 0, Math.PI * 2);
            ctx.fillStyle = '#09090b';
            ctx.fill();
            ctx.lineWidth = 1.4;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(px, py, radius - 0.5, 0, Math.PI * 2);
            ctx.fillStyle = '#18181b';
            ctx.fill();
            ctx.lineWidth = 2.6;
            ctx.strokeStyle = b.color;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(px - radius * 0.28, py - radius * 0.32, radius * 0.2, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.fill();

            ctx.fillStyle = '#fef08a';
          } else {
            // White-key ball: bright solid color + crisp white rim
            ctx.beginPath();
            ctx.arc(px, py, radius, 0, Math.PI * 2);
            ctx.fillStyle = b.color;
            ctx.fill();
            ctx.lineWidth = 2.2;
            ctx.strokeStyle = '#ffffff';
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(px - radius * 0.28, py - radius * 0.32, radius * 0.24, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.fill();

            ctx.fillStyle = '#ffffff';
          }

          const fontSize =
            b.label.length >= 4
              ? Math.max(8.5, Math.round(radius * 0.52))
              : Math.max(10.5, Math.round(radius * 0.68));
          ctx.font = `900 ${fontSize}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.label, px, py + 0.5);

          // Crisp Finger Number Badge (1=Thumb .. 5=Pinky) at top-right of the ball!
          if (b.finger) {
            const fx = px + radius * 0.72;
            const fy = py - radius * 0.72;
            const fr = Math.max(6.5, radius * 0.44);
            ctx.beginPath();
            ctx.arc(fx, fy, fr, 0, Math.PI * 2);
            ctx.fillStyle = '#fef08a';
            ctx.fill();
            ctx.lineWidth = 1.4;
            ctx.strokeStyle = '#18181b';
            ctx.stroke();
            ctx.fillStyle = '#18181b';
            ctx.font = `900 ${Math.max(8, Math.round(fr * 1.35))}px sans-serif`;
            ctx.fillText(String(b.finger), fx, fy + 0.5);
          }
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
  const activeWhiteKeys = boardLayout.whiteKeys;
  const activeBlackKeys = boardLayout.blackKeys;

  return (
    <div
      style={shellStyle}
      className="z-50 bg-slate-950/95 backdrop-blur-sm flex items-center justify-center p-1.5"
    >
      <div className="w-full h-full max-w-4xl max-h-[620px] rounded-2xl bg-amber-50 border-2 border-amber-300 shadow-2xl overflow-hidden flex flex-col">
        {/* Top Bar */}
        <div
          className={`px-3 py-1.5 text-white flex items-center justify-between shrink-0 ${
            isDrumMode
              ? 'bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600'
              : 'bg-gradient-to-r from-indigo-600 to-purple-600'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Gamepad2 className="w-5 h-5 text-amber-200 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-black leading-tight truncate">
                {isDrumMode ? 'ぴあのポン！🥁 GMドラム' : 'ぴあのポン！全20曲ステージ'}
              </h2>
              <div className="text-[10px] text-amber-100 truncate">
                {isDrumMode
                  ? '📱 スマホドラム音源（GM配列）'
                  : bleConnected
                    ? `🎹 PX-S1100 鍵盤でプレイOK（${boardOctaves}オクターブ）`
                    : `📱 画面鍵盤タップでプレイ中（${boardOctaves}オクターブ）`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {phase === 'playing' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('tap');
                    setAssistOn((v) => !v);
                  }}
                  className={`px-2 py-1 rounded-full text-[10px] font-black transition-all ${
                    assistOn
                      ? 'bg-amber-300 text-amber-950 shadow-xs'
                      : 'bg-black/30 text-amber-100/80 border border-white/25'
                  }`}
                >
                  💡アシスト{assistOn ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={finishGame}
                  className="px-2 py-1 rounded-full bg-black/30 hover:bg-black/45 text-[10px] font-black flex items-center gap-1"
                >
                  <Square className="w-2.5 h-2.5 fill-current" />
                  終了
                </button>
              </>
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

        {/* HUD (hidden on song-select so the song list gets maximum space) */}
        {phase !== 'ready' && (
          <div className="px-3 py-1 bg-slate-900 text-white flex items-center justify-between text-xs font-extrabold shrink-0">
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
        )}

        {/* Song Progress & Tempo Bar */}
        {phase === 'playing' && !isDrumMode && (
          <div className="px-3 py-1 bg-slate-950 border-b border-slate-800 flex items-center gap-2 text-[10px] text-amber-100 shrink-0">
            <span className="font-black truncate max-w-[44%]">{selectedSong.title}</span>
            <span className="px-1.5 py-0.5 rounded bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 font-black tabular-nums shrink-0">
              {lap}周目 ×{tempoMult.toFixed(2)}
            </span>
            <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-all duration-150"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((songStepProgress / selectedSong.steps.length) * 100)
                  )}%`,
                }}
              />
            </div>
            <span className="font-bold tabular-nums text-slate-300 shrink-0">
              {songStepProgress}/{selectedSong.steps.length}
            </span>
          </div>
        )}

        {/* Canvas Arena + Overlays */}
        <div className="relative bg-slate-950 flex-1 min-h-0 overflow-hidden">
          <canvas
            ref={canvasRef}
            className="w-full h-full block"
          />

          {/* Audio Loading Overlay */}
          {audioLoading && (
            <div className="absolute inset-0 z-30 bg-slate-950/88 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white space-y-2">
              <div className="w-8 h-8 rounded-full border-4 border-amber-300 border-t-transparent animate-spin" />
              <div className="text-sm font-black text-amber-200">
                🎹 グランドピアノ音源を読み込み中...
              </div>
              <div className="text-[11px] text-slate-300">
                読み込みが完了すると自動でスタートします
              </div>
            </div>
          )}

          {/* Drumstick 4-Count Overlay */}
          {phase === 'playing' && !isDrumMode && countInNum !== null && !lapBanner && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-slate-950/85 border-2 border-amber-300 shadow-lg flex items-center gap-2">
              <span className="text-base">🥁</span>
              <span className="text-lg font-black text-amber-300 tabular-nums">
                {countInNum}
              </span>
              <span className="text-[10px] font-bold text-slate-200">
                / 4 カウント
              </span>
            </div>
          )}

          {/* Lap Clear Celebration Banner */}
          {phase === 'playing' && lapBanner && (
            <div className="pointer-events-none absolute inset-x-3 top-1/3 z-20 rounded-2xl bg-gradient-to-r from-amber-500/95 via-yellow-400/95 to-emerald-400/95 text-slate-950 px-3 py-2.5 text-center shadow-xl border-2 border-white">
              <div className="text-sm font-black">{lapBanner}</div>
              <div className="text-[10px] font-bold opacity-85 mt-0.5">
                そのまま自動でスタートします！
              </div>
            </div>
          )}

          {/* Ready / Landscape-Optimized 2-Column Stage Select Overlay */}
          {phase === 'ready' && (
            <div className="absolute inset-0 bg-slate-950/94 backdrop-blur-xs flex flex-row gap-2.5 p-2 text-white overflow-hidden">
              {/* Left Sidebar: Categories + Settings (compact, never stretched) */}
              <div className="w-[218px] shrink-0 flex flex-col gap-1.5 overflow-y-auto pr-1.5 border-r border-slate-800/90">
                {/* Category Tabs (2-col compact grid, 5th spans 2) */}
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      { id: 'easy', label: '★かんたん', count: '5曲' },
                      { id: 'normal', label: '★★ふつう', count: '6曲' },
                      { id: 'challenge', label: '★★★むず', count: '5曲' },
                      { id: 'master', label: '👑最上級', count: '4曲' },
                      { id: 'drum', label: '🥁 GMドラム', count: '同時押し' },
                    ] as { id: Difficulty; label: string; count: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        playSfx('tap');
                        stopDemo();
                        setDifficulty(tab.id);
                        if (tab.id !== 'drum') {
                          const list = BOUNCE_SONGS_BY_DIFFICULTY[tab.id];
                          if (list.length > 0) setSelectedSongId(list[0].id);
                        }
                      }}
                      className={`rounded-lg py-1 px-1.5 border text-left flex items-center justify-between gap-1 transition-all ${
                        tab.id === 'drum' ? 'col-span-2' : ''
                      } ${
                        difficulty === tab.id
                          ? tab.id === 'drum'
                            ? 'bg-orange-500 text-white border-orange-300 font-black'
                            : tab.id === 'master'
                              ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white border-amber-200 font-black'
                              : 'bg-indigo-500 text-white border-indigo-300 font-black'
                          : 'bg-slate-800/90 text-slate-300 border-slate-700 font-bold hover:bg-slate-700/80'
                      }`}
                    >
                      <span className="text-[10px] leading-tight truncate">{tab.label}</span>
                      <span className="text-[8.5px] opacity-80 shrink-0">{tab.count}</span>
                    </button>
                  ))}
                </div>

                {/* Mode Toggle: Scored vs Practice */}
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('tap');
                      setPracticeMode(false);
                    }}
                    className={`rounded-lg py-1 px-1.5 border text-center transition-all ${
                      !practiceMode
                        ? 'bg-amber-400 text-amber-950 border-amber-200 font-black'
                        : 'bg-slate-800/90 text-slate-300 border-slate-700 font-bold'
                    }`}
                  >
                    <div className="text-[10px] leading-tight">🏆 本番</div>
                    <div className="text-[7.5px] opacity-80">スコア記録</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('tap');
                      setPracticeMode(true);
                    }}
                    className={`rounded-lg py-1 px-1.5 border text-center transition-all ${
                      practiceMode
                        ? 'bg-emerald-400 text-emerald-950 border-emerald-200 font-black'
                        : 'bg-slate-800/90 text-slate-300 border-slate-700 font-bold'
                    }`}
                  >
                    <div className="text-[10px] leading-tight">🌱 練習</div>
                    <div className="text-[7.5px] opacity-80">ミスOK</div>
                  </button>
                </div>

                {/* Hand Selector (Right / Left / Both) for Master Classical Scores */}
                {difficulty === 'master' && (
                  <div className="rounded-lg bg-slate-900/95 border border-amber-400/50 p-1.5 space-y-1">
                    <div className="text-[9.5px] font-black text-amber-200">
                      👐 パート選択（原典スコア）
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'left', label: '🤚 左手' },
                          { id: 'right', label: '🖐 右手' },
                          { id: 'both', label: '👐 両手' },
                        ] as { id: HandMode; label: string }[]
                      ).map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => {
                            playSfx('tap');
                            stopDemo();
                            setHandMode(h.id);
                          }}
                          className={`py-1 rounded-md text-[9.5px] font-black transition-all ${
                            handMode === h.id
                              ? 'bg-gradient-to-r from-amber-400 to-rose-400 text-slate-950 shadow-xs'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          {h.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Start Tempo, Accompaniment & Key Assist */}
                <div className="rounded-lg bg-slate-900/95 border border-slate-800 p-1.5 space-y-1">
                  <div className="grid grid-cols-2 gap-1">
                    {!isDrumMode && (
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('tap');
                          setAccompanimentOn((v) => !v);
                        }}
                        className={`py-1 px-1 rounded-md text-[9px] font-black border transition-all ${
                          accompanimentOn
                            ? 'bg-sky-400 text-sky-950 border-sky-200'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}
                      >
                        {accompanimentOn ? '🎼 伴奏ON' : '🔇 伴奏OFF'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('tap');
                        setAssistOn((v) => !v);
                      }}
                      className={`py-1 px-1 rounded-md text-[9px] font-black border transition-all ${
                        isDrumMode ? 'col-span-2' : ''
                      } ${
                        assistOn
                          ? 'bg-amber-300 text-amber-950 border-amber-200'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {assistOn ? '💡 アシストON' : '💡 アシストOFF'}
                    </button>
                  </div>
                  {!isDrumMode && (
                    <>
                      <div className="text-[9px] font-black text-amber-200/90">⏱ 開始テンポ</div>
                      <div className="grid grid-cols-5 gap-0.5">
                        {START_TEMPO_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              playSfx('tap');
                              setStartTempo(opt.value);
                            }}
                            className={`py-1 rounded text-[9px] font-black tabular-nums transition-all ${
                              startTempo === opt.value
                                ? 'bg-amber-400 text-amber-950'
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                            }`}
                          >
                            {opt.label.replace('×', '')}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* High Score Mini Badge */}
                <div className="mt-auto flex items-center justify-between px-1.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800 text-[9.5px] text-slate-300">
                  <span className="flex items-center gap-1 font-bold">
                    <Trophy className="w-3 h-3 text-amber-400" />
                    ハイスコア
                  </span>
                  <span className="font-black text-amber-300 tabular-nums">
                    {highScore.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Right Main Area: Spacious Song Grid OR Drum Difficulty */}
              <div className="flex-1 min-w-0 flex flex-col min-h-0">
                {!isDrumMode ? (
                  <>
                    <div className="flex items-center justify-between text-[10px] text-slate-300 pb-1 px-0.5 shrink-0">
                      <span className="font-black text-amber-200">
                        🎵 曲を選んで「弾く」または「お手本」をタップ
                      </span>
                      <span className="text-[9px] opacity-80">
                        ×{startTempo.toFixed(2)}開始 → 1周ごと+0.15UP
                      </span>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 gap-1.5 pr-0.5 content-start">
                      {currentTabSongs.map((s) => {
                        const active = s.id === selectedSong.id;
                        return (
                          <div
                            key={s.id}
                            className={`rounded-xl px-2.5 py-2 border flex flex-col justify-between gap-1.5 transition-all ${
                              active
                                ? 'bg-indigo-600/35 border-amber-300 shadow-xs'
                                : 'bg-slate-800/85 border-slate-700/80 hover:border-slate-500'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                playSfx('tap');
                                setSelectedSongId(s.id);
                              }}
                              className="text-left w-full min-w-0"
                            >
                              <div className="text-xs font-black leading-snug truncate">
                                {s.title}
                              </div>
                              <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                                <span className="text-[9px] text-slate-300 font-bold">
                                  全{s.steps.length}音
                                </span>
                                {(s.boardOctaves === 3 || s.twoOctaves) && (
                                  <span className="px-1 py-0.2 rounded bg-sky-500/30 text-sky-200 text-[8px] font-black">
                                    {s.boardOctaves === 3 ? '3オクターブ' : '2オクターブ'}
                                  </span>
                                )}
                                {s.hasBlackKeys && (
                                  <span className="px-1 py-0.2 rounded bg-purple-500/35 text-purple-200 text-[8px] font-black">
                                    黒鍵
                                  </span>
                                )}
                              </div>
                            </button>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void toggleDemo(s)}
                                className={`flex-1 py-1.5 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 active:scale-95 transition-all ${
                                  playingDemoSongId === s.id
                                    ? 'bg-rose-500 hover:bg-rose-400 text-white'
                                    : 'bg-sky-500/85 hover:bg-sky-400 text-white'
                                }`}
                                title="お手本演奏を聴く"
                              >
                                {playingDemoSongId === s.id ? (
                                  <>
                                    <Square className="w-2.5 h-2.5 fill-current" />
                                    停止
                                  </>
                                ) : (
                                  <>
                                    <Volume2 className="w-3 h-3" />
                                    お手本
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => void startGame(s)}
                                className="flex-1 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-[10.5px] font-black flex items-center justify-center gap-1 active:scale-95"
                              >
                                <Play className="w-3 h-3 fill-current" />
                                弾く
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center space-y-3 text-center px-3">
                    <p className="text-xs text-slate-200 max-w-sm leading-relaxed">
                      黄色い線でつながった玉は同時押し！スマホから本物のドラム音が鳴るよ（PX-S1100はC2〜C3またはC4〜C5で反応）
                    </p>
                    <div className="grid grid-cols-3 gap-2 w-full max-w-sm">
                      {(['easy', 'normal', 'hard'] as DrumLevel[]).map((lv) => (
                        <button
                          key={lv}
                          type="button"
                          onClick={() => {
                            playSfx('tap');
                            setDrumLevel(lv);
                          }}
                          className={`rounded-xl py-2 px-1.5 border text-center transition-all ${
                            drumLevel === lv
                              ? 'bg-rose-500 text-white border-rose-300 font-black shadow-xs'
                              : 'bg-slate-800/90 text-slate-300 border-slate-700 font-bold'
                          }`}
                        >
                          <div className="text-xs">{DRUM_LEVEL_CONFIG[lv].label}</div>
                          <div className="text-[9px] opacity-85 mt-0.5">
                            {DRUM_LEVEL_CONFIG[lv].desc}
                          </div>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => void startGame()}
                      className="px-8 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-sm font-black shadow-lg flex items-center gap-2 active:scale-95"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      ドラムスタート！
                    </button>
                  </div>
                )}
              </div>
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

        {/* Interactive Piano / GM Drum Keyboard (0px horizontal padding/gap = 100% pixel-aligned with canvas lanes!) */}
        <div className="relative h-[27%] min-h-[76px] max-h-[112px] bg-stone-800 px-0 py-0.5 select-none touch-manipulation shrink-0">
          <div
            className="grid h-full w-full"
            style={{
              gridTemplateColumns: `repeat(${activeWhiteKeys.length}, minmax(0, 1fr))`,
              gap: '0px',
            }}
          >
            {activeWhiteKeys.map((k) => {
              const state = litKeys[k.midi];
              const isAssistTarget =
                phase === 'playing' && assistOn && nextAssistMidis.includes(k.midi);
              return (
                <button
                  key={k.midi}
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleKeyInput(isDrumMode ? k.drumMidi : k.midi, 105, true);
                  }}
                  className={`h-full rounded-b-md flex flex-col items-center justify-end pb-1 transition-all font-black border-b-4 border-r border-stone-300/90 last:border-r-0 ${
                    useTwoOctaves ? 'text-[8.5px]' : isDrumMode ? 'text-[9px]' : 'text-xs'
                  } ${
                    state === 'hit'
                      ? 'bg-emerald-300 border-emerald-500 text-emerald-950 scale-[0.97]'
                      : state === 'miss'
                        ? 'bg-rose-400 border-rose-600 text-white scale-[0.97]'
                        : state === 'press'
                          ? 'bg-amber-200 border-amber-400 text-amber-950 scale-[0.98]'
                          : isAssistTarget
                            ? 'bg-amber-200 border-amber-500 text-amber-950 ring-2 ring-amber-400 shadow-[inset_0_0_12px_rgba(245,158,11,0.55)]'
                            : 'bg-white border-stone-300 text-stone-700 active:bg-amber-100'
                  }`}
                >
                  {isAssistTarget && (
                    nextAssistFingers[k.midi] ? (
                      <span className="w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-black flex items-center justify-center mb-auto mt-1 shadow-xs">
                        {nextAssistFingers[k.midi]}
                      </span>
                    ) : (
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping mb-auto mt-1.5" />
                    )
                  )}
                  <span
                    className={`${useTwoOctaves ? 'w-2 h-2 mb-0.5' : 'w-2.5 h-2.5 mb-1'} rounded-full`}
                    style={{ backgroundColor: isDrumMode ? k.drumColor : k.color }}
                  />
                  <span className="leading-none text-center">
                    {isDrumMode ? k.drumLabel : k.solfege}
                  </span>
                  {useTwoOctaves && k.octTag && (
                    <span className="text-[6.5px] opacity-60 leading-none mt-0.5">{k.octTag}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Black Keys Overlay */}
          {activeBlackKeys.map((bk) => {
            const state = litKeys[bk.midi];
            const isAssistTarget =
              phase === 'playing' && assistOn && nextAssistMidis.includes(bk.midi);
            const widthPct = boardLayout.blackWidthRatio * 100;
            return (
              <button
                key={bk.midi}
                type="button"
                aria-label={isDrumMode ? bk.drumLabel : bk.solfege}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleKeyInput(isDrumMode ? bk.drumMidi : bk.midi, 105, true);
                }}
                style={{
                  left: `${bk.xRatio * 100}%`,
                  width: `${widthPct}%`,
                  transform: 'translateX(-50%)',
                }}
                className={`absolute top-0.5 h-[56%] rounded-b-md border border-stone-600 z-10 flex flex-col items-center justify-end pb-1 font-black transition-all ${
                  useTwoOctaves
                    ? 'text-[6.5px]'
                    : isDrumMode
                      ? 'text-[7.5px]'
                      : 'text-[9px]'
                } ${
                  state === 'hit'
                    ? 'bg-emerald-500 text-white scale-95'
                    : state === 'miss'
                      ? 'bg-rose-500 text-white scale-95'
                      : state === 'press'
                        ? 'bg-amber-500 text-stone-950'
                        : isAssistTarget
                          ? 'bg-amber-400 text-amber-950 border-yellow-200 ring-2 ring-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.9)]'
                          : 'bg-stone-950 text-amber-200 active:bg-stone-700'
                }`}
              >
                {isAssistTarget && (
                  nextAssistFingers[bk.midi] ? (
                    <span className="w-3.5 h-3.5 rounded-full bg-white text-amber-950 text-[8px] font-black flex items-center justify-center mb-auto mt-0.5 shadow-xs">
                      {nextAssistFingers[bk.midi]}
                    </span>
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-white animate-ping mb-auto mt-1" />
                  )
                )}
                {showBlackLabels && (
                  <>
                    <span
                      className="w-1.5 h-1.5 rounded-full mb-0.5 border border-white/60"
                      style={{ backgroundColor: isDrumMode ? bk.drumColor : bk.color }}
                    />
                    <span className="leading-none">
                      {isDrumMode ? bk.drumLabel : bk.solfege}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
