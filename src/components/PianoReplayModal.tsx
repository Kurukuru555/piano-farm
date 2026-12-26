import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Pause, Play, RotateCcw, X } from 'lucide-react';
import { useForcedLandscape } from '../hooks/useForcedLandscape';
import {
  buildReplayTimeline,
  MidiPlaybackEngine,
  PlaybackToneId,
  ReplayTimeline,
} from '../lib/midiRecorder';
import { playSfx } from '../lib/sfx';
import { OutputTarget, PracticeRecording } from '../types/game';

export type ReplayVisualMode = 'grand' | 'roll';

interface PianoReplayModalProps {
  recording: PracticeRecording;
  tone: PlaybackToneId;
  bleConnected: boolean;
  outputTarget: OutputTarget;
  onChangeOutputTarget: (target: OutputTarget) => void;
  sendMidi?: (bytes: number[]) => void;
  onClose: () => void;
}

interface KeyGeom {
  midi: number;
  isBlack: boolean;
  whiteIndex: number; // for white keys: 0..N-1; for black keys: preceding white index
  octaveLabel?: string;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
}

const BLACK_SEMITONES = new Set([1, 3, 6, 8, 10]);

function buildKeyRange(minNote: number, maxNote: number): {
  startMidi: number;
  endMidi: number;
  keys: KeyGeom[];
  whiteCount: number;
  keyByMidi: Map<number, KeyGeom>;
} {
  // Snap to full C..B octaves, minimum 3 octaves (C3..B5), max 5 octaves (C2..B6)
  let startOct = Math.floor(minNote / 12) - 1;
  let endOct = Math.floor(maxNote / 12) - 1;

  startOct = Math.max(1, Math.min(3, startOct));
  endOct = Math.min(6, Math.max(5, endOct));
  if (endOct - startOct < 2) {
    endOct = Math.min(6, startOct + 2);
  }
  if (endOct - startOct > 4) {
    // Keep up to 5 octaves centered on the performance
    const midOct = Math.round(((minNote + maxNote) / 2) / 12) - 1;
    startOct = Math.max(1, midOct - 2);
    endOct = Math.min(6, startOct + 4);
  }

  const startMidi = (startOct + 1) * 12; // C of startOct
  const endMidi = (endOct + 2) * 12 - 1; // B of endOct

  const keys: KeyGeom[] = [];
  const keyByMidi = new Map<number, KeyGeom>();
  let whiteIdx = 0;

  for (let m = startMidi; m <= endMidi; m++) {
    const semi = m % 12;
    const isBlack = BLACK_SEMITONES.has(semi);
    if (!isBlack) {
      const oct = Math.floor(m / 12) - 1;
      const g: KeyGeom = {
        midi: m,
        isBlack: false,
        whiteIndex: whiteIdx,
        octaveLabel: semi === 0 ? `C${oct}` : undefined,
      };
      keys.push(g);
      keyByMidi.set(m, g);
      whiteIdx++;
    } else {
      const g: KeyGeom = {
        midi: m,
        isBlack: true,
        whiteIndex: Math.max(0, whiteIdx - 1),
      };
      keys.push(g);
      keyByMidi.set(m, g);
    }
  }

  return { startMidi, endMidi, keys, whiteCount: whiteIdx, keyByMidi };
}

function getKeyRect(
  g: KeyGeom,
  whiteCount: number,
  kbLeft: number,
  kbWidth: number,
  kbTop: number,
  kbHeight: number
): { x: number; y: number; w: number; h: number; cx: number } {
  const whiteW = kbWidth / whiteCount;
  if (!g.isBlack) {
    const x = kbLeft + g.whiteIndex * whiteW;
    return { x, y: kbTop, w: whiteW, h: kbHeight, cx: x + whiteW * 0.5 };
  }
  const blackW = whiteW * 0.62;
  const blackH = kbHeight * 0.61;
  const x = kbLeft + (g.whiteIndex + 1) * whiteW - blackW * 0.5;
  return { x, y: kbTop, w: blackW, h: blackH, cx: x + blackW * 0.5 };
}

function formatClock(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const PianoReplayModal: React.FC<PianoReplayModalProps> = ({
  recording,
  tone,
  bleConnected,
  outputTarget,
  onChangeOutputTarget,
  sendMidi,
  onClose,
}) => {
  const { shellStyle } = useForcedLandscape();

  const timeline: ReplayTimeline = useMemo(
    () => buildReplayTimeline(recording),
    [recording]
  );

  const keyRange = useMemo(
    () => buildKeyRange(timeline.minNote, timeline.maxNote),
    [timeline.minNote, timeline.maxNote]
  );

  const [visualMode, setVisualMode] = useState<ReplayVisualMode>('grand');
  const [speed, setSpeed] = useState<number>(1.0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [elapsedMs, setElapsedMs] = useState<number>(0);

  const engineRef = useRef<MidiPlaybackEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new MidiPlaybackEngine();
  }

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const elapsedRef = useRef<number>(0);
  const visualModeRef = useRef<ReplayVisualMode>('grand');
  const isPlayingRef = useRef<boolean>(false);
  const particlesRef = useRef<SparkParticle[]>([]);
  const lastParticleEmitMapRef = useRef<Map<number, number>>(new Map());
  const damperSmoothRef = useRef<number>(0);

  visualModeRef.current = visualMode;
  isPlayingRef.current = isPlaying;

  const startFrom = useCallback(
    (offsetMs: number, nextSpeed = speed, nextTarget = outputTarget) => {
      const engine = engineRef.current;
      if (!engine) return;
      const clampedOffset = Math.max(0, Math.min(timeline.totalMs - 60, offsetMs));
      elapsedRef.current = clampedOffset;
      setElapsedMs(clampedOffset);
      setIsPlaying(true);

      const midiOut = bleConnected && nextTarget === 'piano' ? sendMidi : undefined;

      engine.play(
        recording,
        tone,
        () => {},
        () => {
          setIsPlaying(false);
          elapsedRef.current = timeline.totalMs;
          setElapsedMs(timeline.totalMs);
        },
        midiOut,
        {
          startOffsetMs: clampedOffset,
          speed: nextSpeed,
          onTimeUpdate: (ms) => {
            elapsedRef.current = ms;
            setElapsedMs(ms);
          },
          onLoadingChange: (loading) => {
            setIsLoading(loading);
          },
        }
      );
    },
    [bleConnected, outputTarget, recording, sendMidi, speed, timeline.totalMs, tone]
  );

  const pausePlayback = useCallback(() => {
    engineRef.current?.stop();
    setIsPlaying(false);
    setIsLoading(false);
  }, []);

  // Auto-start playback when modal opens, clean up on close
  useEffect(() => {
    const tid = window.setTimeout(() => {
      startFrom(0, 1.0, outputTarget);
    }, 120);
    return () => {
      window.clearTimeout(tid);
      engineRef.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording.id]);

  const handleTogglePlay = () => {
    playSfx('tap');
    if (isPlaying) {
      pausePlayback();
    } else {
      const from = elapsedRef.current >= timeline.totalMs - 100 ? 0 : elapsedRef.current;
      startFrom(from);
    }
  };

  const handleRestart = () => {
    playSfx('tap');
    particlesRef.current = [];
    startFrom(0);
  };

  const handleSpeedChange = (nextSpeed: number) => {
    playSfx('tap');
    setSpeed(nextSpeed);
    if (isPlaying) {
      startFrom(elapsedRef.current, nextSpeed, outputTarget);
    }
  };

  const handleSeek = (nextMs: number) => {
    elapsedRef.current = nextMs;
    setElapsedMs(nextMs);
    if (isPlaying) {
      startFrom(nextMs);
    }
  };

  const handleTargetSwitch = (nextTarget: OutputTarget) => {
    playSfx('tap');
    onChangeOutputTarget(nextTarget);
    if (isPlaying) {
      startFrom(elapsedRef.current, speed, nextTarget);
    }
  };

  // ---- 60fps Retina HiDPI Canvas Renderer ----
  useEffect(() => {
    let rafId = 0;
    let lastPerf = performance.now();

    const draw = (perfNow: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (perfNow - lastPerf) / 1000));
      lastPerf = perfNow;

      const canvas = canvasRef.current;
      if (canvas) {
        const cw = canvas.clientWidth;
        const ch = canvas.clientHeight;
        if (cw > 20 && ch > 20) {
          const dpr = Math.min(3, window.devicePixelRatio || 2);
          const targetW = Math.round(cw * dpr);
          const targetH = Math.round(ch * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            renderFrame(ctx, cw, ch, dt, perfNow);
          }
        }
      }
      rafId = window.requestAnimationFrame(draw);
    };

    const renderFrame = (
      ctx: CanvasRenderingContext2D,
      cw: number,
      ch: number,
      dt: number,
      perfNow: number
    ) => {
      const tMs = elapsedRef.current;
      const mode = visualModeRef.current;

      const stageH = Math.round(ch * 0.58);
      const feltH = 7;
      const kbTop = stageH + feltH;
      const kbH = ch - kbTop;
      const kbLeft = 4;
      const kbWidth = cw - 8;

      // 1. Evaluate active physical keys, audible vibrating strings, and damper state
      const pressedKeys = new Map<number, { velocity: number; ageMs: number }>();
      for (const s of timeline.keySpans) {
        if (s.startMs > tMs) break;
        if (s.endMs >= tMs) {
          pressedKeys.set(s.note, { velocity: s.velocity, ageMs: tMs - s.startMs });
        }
      }

      const vibratingStrings = new Map<number, { velocity: number; ageMs: number; decay: number }>();
      for (const s of timeline.soundSpans) {
        if (s.startMs > tMs) break;
        if (s.endMs >= tMs) {
          const ageMs = tMs - s.startMs;
          const dur = Math.max(80, s.endMs - s.startMs);
          const decay = Math.max(0.18, 1 - (ageMs / dur) * 0.72);
          vibratingStrings.set(s.note, { velocity: s.velocity, ageMs, decay });
        }
      }

      let damperActive = false;
      for (const d of timeline.damperSpans) {
        if (d.startMs <= tMs && d.endMs >= tMs) {
          damperActive = true;
          break;
        }
      }
      const damperTarget = damperActive ? 1 : 0;
      damperSmoothRef.current += (damperTarget - damperSmoothRef.current) * Math.min(1, dt * 16);

      // 2. Render Upper Stage (Mode A: Grand Piano Interior vs Mode B: Glowing Piano Roll)
      if (mode === 'grand') {
        drawGrandPianoInterior(
          ctx,
          cw,
          stageH,
          kbLeft,
          kbWidth,
          vibratingStrings,
          pressedKeys,
          damperSmoothRef.current,
          perfNow
        );
      } else {
        drawPianoRollStage(
          ctx,
          cw,
          stageH,
          kbLeft,
          kbWidth,
          tMs,
          pressedKeys,
          perfNow
        );
      }

      // 3. Emit & Update Spark Particles
      const particles = particlesRef.current;
      const emitMap = lastParticleEmitMapRef.current;
      if (isPlayingRef.current) {
        const activeSource = mode === 'grand' ? vibratingStrings : pressedKeys;
        for (const [midi, info] of activeSource.entries()) {
          const g = keyRange.keyByMidi.get(midi);
          if (!g) continue;
          const lastEmit = emitMap.get(midi) || 0;
          if (info.ageMs < 90 && perfNow - lastEmit > 70) {
            emitMap.set(midi, perfNow);
            const rect = getKeyRect(g, keyRange.whiteCount, kbLeft, kbWidth, kbTop, kbH);
            const count = info.velocity > 85 ? 5 : 3;
            for (let i = 0; i < count; i++) {
              const color =
                mode === 'grand'
                  ? i % 2 === 0
                    ? '#fde68a'
                    : '#fbbf24'
                  : midi < 60
                    ? i % 2 === 0
                      ? '#34d399'
                      : '#38bdf8'
                    : i % 2 === 0
                      ? '#fbbf24'
                      : '#fb923c';
              particles.push({
                x: rect.cx + (Math.random() - 0.5) * rect.w * 0.7,
                y: mode === 'grand' ? stageH - 22 - Math.random() * 14 : stageH - 4,
                vx: (Math.random() - 0.5) * 34,
                vy: -(45 + Math.random() * 75),
                size: 1.5 + Math.random() * 2.2,
                alpha: 0.95,
                color,
              });
            }
          }
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy *= 0.97;
        p.alpha -= dt * 1.35;
        if (p.alpha <= 0.02 || p.y < 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Red Velvet Felt Strip separating upper stage and keyboard
      const feltGrad = ctx.createLinearGradient(0, stageH, 0, kbTop);
      feltGrad.addColorStop(0, '#450a0a');
      feltGrad.addColorStop(0.45, '#b91c1c');
      feltGrad.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = feltGrad;
      ctx.fillRect(0, stageH, cw, feltH);

      // 5. Realistic 3D Piano Keyboard
      drawKeyboard(ctx, cw, ch, kbLeft, kbWidth, kbTop, kbH, pressedKeys, mode);

      // 6. Bottom-Right 3-Pedal Brass HUD
      drawPedalHud(ctx, cw, ch, damperSmoothRef.current);
    };

    const drawGrandPianoInterior = (
      ctx: CanvasRenderingContext2D,
      cw: number,
      stageH: number,
      kbLeft: number,
      kbWidth: number,
      vibratingStrings: Map<number, { velocity: number; ageMs: number; decay: number }>,
      pressedKeys: Map<number, { velocity: number; ageMs: number }>,
      damperAmt: number,
      perfNow: number
    ) => {
      // Rich dark lacquer case background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, stageH);
      bgGrad.addColorStop(0, '#120d0a');
      bgGrad.addColorStop(0.55, '#1e1610');
      bgGrad.addColorStop(1, '#140f0c');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cw, stageH);

      // Warm spruce soundboard inside the harp frame
      const boardGrad = ctx.createLinearGradient(0, 0, cw, stageH);
      boardGrad.addColorStop(0, '#593d22');
      boardGrad.addColorStop(0.45, '#7c562f');
      boardGrad.addColorStop(0.85, '#4d331a');
      boardGrad.addColorStop(1, '#2b1c0e');
      ctx.fillStyle = boardGrad;
      ctx.fillRect(10, 6, cw - 20, stageH - 12);

      // Subtle damper resonance golden aura over soundboard
      if (damperAmt > 0.02) {
        const resGrad = ctx.createRadialGradient(
          cw * 0.5,
          stageH * 0.55,
          10,
          cw * 0.5,
          stageH * 0.55,
          cw * 0.55
        );
        resGrad.addColorStop(0, `rgba(251, 191, 36, ${0.18 * damperAmt})`);
        resGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = resGrad;
        ctx.fillRect(10, 6, cw - 20, stageH - 12);
      }

      // Brushed gold cast-iron harp frame curves & acoustic portholes
      ctx.save();
      const goldGrad = ctx.createLinearGradient(0, 0, cw, stageH);
      goldGrad.addColorStop(0, '#d9a441');
      goldGrad.addColorStop(0.5, '#f6d379');
      goldGrad.addColorStop(1, '#a97423');

      // Curved grand piano rim shadow on upper-right
      ctx.fillStyle = '#0e0a08';
      ctx.beginPath();
      ctx.moveTo(cw * 0.62, 0);
      ctx.quadraticCurveTo(cw * 0.92, stageH * 0.14, cw, stageH * 0.42);
      ctx.lineTo(cw, 0);
      ctx.closePath();
      ctx.fill();

      // Gold cast-iron frame top curved rib
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(12, 12);
      ctx.lineTo(cw * 0.6, 12);
      ctx.quadraticCurveTo(cw * 0.88, stageH * 0.2, cw - 12, stageH * 0.45);
      ctx.stroke();

      // Diagonal structural harp struts
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cw * 0.27, 10);
      ctx.lineTo(cw * 0.31, stageH - 12);
      ctx.moveTo(cw * 0.61, 12);
      ctx.lineTo(cw * 0.58, stageH - 12);
      ctx.stroke();

      // Iconic circular gold frame soundholes on the right harp plate
      const holes = [
        { x: cw * 0.72, y: stageH * 0.28, r: Math.min(13, stageH * 0.08) },
        { x: cw * 0.81, y: stageH * 0.36, r: Math.min(11, stageH * 0.065) },
        { x: cw * 0.89, y: stageH * 0.46, r: Math.min(9, stageH * 0.055) },
      ];
      for (const h of holes) {
        ctx.fillStyle = '#2a1a0d';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f5d27a';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();

      // Strings for every key in range
      const hammerBaseY = stageH - 16;
      const whiteW = kbWidth / keyRange.whiteCount;

      for (const g of keyRange.keys) {
        const rect = getKeyRect(g, keyRange.whiteCount, kbLeft, kbWidth, 0, 10);
        const sx = rect.cx;
        // Higher notes have slightly shorter strings (grand piano harp profile)
        const normPos = (g.midi - keyRange.startMidi) / Math.max(1, keyRange.endMidi - keyRange.startMidi);
        const topY = 12 + normPos * normPos * (stageH * 0.42);
        const isBass = g.midi < 52;

        const vib = vibratingStrings.get(g.midi);
        if (vib) {
          const velNorm = Math.max(0.25, vib.velocity / 127);
          const amp = (1.6 + velNorm * 3.8) * vib.decay;
          const phase = perfNow * 0.055 + g.midi * 1.7;

          // Golden vibrating aura glow
          ctx.save();
          const auraGrad = ctx.createLinearGradient(sx, hammerBaseY, sx, topY);
          auraGrad.addColorStop(0, `rgba(253, 224, 71, ${0.75 * vib.decay})`);
          auraGrad.addColorStop(0.55, `rgba(251, 191, 36, ${0.42 * vib.decay})`);
          auraGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.strokeStyle = auraGrad;
          ctx.lineWidth = 5.5 + velNorm * 4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sx, hammerBaseY);
          ctx.lineTo(sx, topY);
          ctx.stroke();

          // Vibrating sinusoidal string wave
          ctx.strokeStyle = '#fef9c3';
          ctx.lineWidth = isBass ? 1.8 : 1.35;
          ctx.shadowColor = '#fbbf24';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          const segs = 14;
          for (let i = 0; i <= segs; i++) {
            const u = i / segs;
            const y = hammerBaseY - u * (hammerBaseY - topY);
            const env = Math.sin(u * Math.PI);
            const dx = Math.sin(phase + u * Math.PI * 2.5) * amp * env;
            if (i === 0) ctx.moveTo(sx + dx, y);
            else ctx.lineTo(sx + dx, y);
          }
          ctx.stroke();
          ctx.restore();
        } else {
          // Resting string (copper for bass, silver-gold steel for treble)
          ctx.strokeStyle = isBass ? 'rgba(205, 133, 63, 0.58)' : 'rgba(226, 214, 185, 0.36)';
          ctx.lineWidth = isBass ? 1.35 : 0.85;
          ctx.beginPath();
          ctx.moveTo(sx, hammerBaseY);
          ctx.lineTo(sx, topY);
          ctx.stroke();
        }
      }

      // Red damper felt rail behind hammers
      ctx.fillStyle = '#881337';
      ctx.fillRect(kbLeft, hammerBaseY - 4, kbWidth, 4);

      // White wool felt hammers (spring forward sharply on key strike!)
      const hammerW = Math.max(3.5, Math.min(8.5, whiteW * 0.36));
      const hammerH = Math.max(14, Math.min(24, stageH * 0.14));

      for (const g of keyRange.keys) {
        const rect = getKeyRect(g, keyRange.whiteCount, kbLeft, kbWidth, 0, 10);
        const pressed = pressedKeys.get(g.midi);
        const vib = vibratingStrings.get(g.midi);

        // Hammer jumps upward during initial 150ms strike, then rests slightly raised if held
        let lift = 0;
        if (vib && vib.ageMs < 160) {
          const u = vib.ageMs / 160;
          const strikePulse = Math.sin(Math.min(1, u * 1.45) * Math.PI);
          lift = strikePulse * (12 + (vib.velocity / 127) * 10);
        } else if (pressed) {
          lift = 4;
        }

        const hx = rect.cx - hammerW * 0.5;
        const hy = hammerBaseY - hammerH * 0.5 - lift;

        // Wooden hammer shank
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(rect.cx, stageH);
        ctx.lineTo(rect.cx, hy + hammerH * 0.6);
        ctx.stroke();

        // White felt hammer head
        ctx.save();
        if (lift > 5) {
          ctx.shadowColor = '#fbbf24';
          ctx.shadowBlur = 10;
        }
        const hGrad = ctx.createLinearGradient(hx, hy, hx + hammerW, hy);
        hGrad.addColorStop(0, lift > 5 ? '#fef3c7' : '#d6d3d1');
        hGrad.addColorStop(0.5, '#ffffff');
        hGrad.addColorStop(1, lift > 5 ? '#fde68a' : '#a8a29e');
        ctx.fillStyle = hGrad;
        ctx.beginPath();
        ctx.roundRect(hx, hy, hammerW, hammerH, 3);
        ctx.fill();

        // Subtle mahogany hammer molding at base
        ctx.fillStyle = '#92400e';
        ctx.fillRect(hx + 0.5, hy + hammerH - 4, hammerW - 1, 3.5);
        ctx.restore();
      }

      // Glossy diagonal lid reflection sheen across top-left
      const sheen = ctx.createLinearGradient(0, 0, cw * 0.45, stageH * 0.55);
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
      sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.02)');
      sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(cw * 0.48, 0);
      ctx.lineTo(cw * 0.16, stageH);
      ctx.lineTo(0, stageH);
      ctx.closePath();
      ctx.fill();
    };

    const drawPianoRollStage = (
      ctx: CanvasRenderingContext2D,
      cw: number,
      stageH: number,
      kbLeft: number,
      kbWidth: number,
      tMs: number,
      pressedKeys: Map<number, { velocity: number; ageMs: number }>,
      _perfNow: number
    ) => {
      // Deep midnight-indigo stage backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, stageH);
      bgGrad.addColorStop(0, '#090d1f');
      bgGrad.addColorStop(0.65, '#111936');
      bgGrad.addColorStop(1, '#17254a');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cw, stageH);

      // Subtle vertical octave & key lanes aligned with keyboard below
      const whiteW = kbWidth / keyRange.whiteCount;
      for (const g of keyRange.keys) {
        if (g.isBlack) continue;
        const x = kbLeft + g.whiteIndex * whiteW;
        if (g.octaveLabel) {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
          ctx.lineWidth = 1;
        } else {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
          ctx.lineWidth = 0.6;
        }
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, stageH);
        ctx.stroke();
      }

      // Lookahead window: 2,400 ms cascades from top (y=0) down to keyboard line (y=stageH)
      const lookaheadMs = 2400;
      const pxPerMs = stageH / lookaheadMs;

      for (const s of timeline.keySpans) {
        if (s.startMs > tMs + lookaheadMs) break;
        if (s.endMs < tMs - 60) continue;

        const g = keyRange.keyByMidi.get(s.note);
        if (!g) continue;
        const rect = getKeyRect(g, keyRange.whiteCount, kbLeft, kbWidth, 0, 10);

        const bottomY = stageH - (s.startMs - tMs) * pxPerMs;
        const topY = stageH - (s.endMs - tMs) * pxPerMs;
        const clampedTop = Math.max(-10, topY);
        const clampedBottom = Math.min(stageH, bottomY);
        const barH = Math.max(6, clampedBottom - clampedTop);
        if (clampedBottom <= 0 || clampedTop >= stageH) continue;

        const pad = g.isBlack ? 1 : 2;
        const bx = rect.x + pad;
        const bw = Math.max(4, rect.w - pad * 2);

        const isLeftHand = s.note < 60;
        const isHitting = s.startMs <= tMs && s.endMs >= tMs;

        ctx.save();
        const barGrad = ctx.createLinearGradient(bx, clampedTop, bx, clampedBottom);
        if (isLeftHand) {
          barGrad.addColorStop(0, g.isBlack ? '#0ea5e9' : '#34d399');
          barGrad.addColorStop(1, g.isBlack ? '#38bdf8' : '#2dd4bf');
        } else {
          barGrad.addColorStop(0, g.isBlack ? '#f97316' : '#fbbf24');
          barGrad.addColorStop(1, g.isBlack ? '#fb7185' : '#f59e0b');
        }

        ctx.fillStyle = barGrad;
        ctx.shadowColor = isLeftHand ? '#22d3ee' : '#fbbf24';
        ctx.shadowBlur = isHitting ? 16 : 6;
        ctx.beginPath();
        ctx.roundRect(bx, clampedTop, bw, barH, 4);
        ctx.fill();

        // Inner glossy highlight edge
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      // Luminous impact blooms along the keyboard line for currently pressed keys
      for (const [midi, info] of pressedKeys.entries()) {
        const g = keyRange.keyByMidi.get(midi);
        if (!g) continue;
        const rect = getKeyRect(g, keyRange.whiteCount, kbLeft, kbWidth, 0, 10);
        const isLeft = midi < 60;
        const glowColor = isLeft ? '56, 189, 248' : '251, 191, 36';
        const r = 16 + (info.velocity / 127) * 14;
        const bloom = ctx.createRadialGradient(rect.cx, stageH, 2, rect.cx, stageH, r);
        bloom.addColorStop(0, `rgba(255, 255, 255, 0.92)`);
        bloom.addColorStop(0.35, `rgba(${glowColor}, 0.65)`);
        bloom.addColorStop(1, `rgba(${glowColor}, 0)`);
        ctx.fillStyle = bloom;
        ctx.beginPath();
        ctx.arc(rect.cx, stageH, r, Math.PI, 0);
        ctx.fill();
      }
    };

    const drawKeyboard = (
      ctx: CanvasRenderingContext2D,
      cw: number,
      ch: number,
      kbLeft: number,
      kbWidth: number,
      kbTop: number,
      kbH: number,
      pressedKeys: Map<number, { velocity: number; ageMs: number }>,
      mode: ReplayVisualMode
    ) => {
      // Dark wood keybed underneath
      ctx.fillStyle = '#0c0a09';
      ctx.fillRect(0, kbTop, cw, ch - kbTop);

      // Draw White Keys first
      for (const g of keyRange.keys) {
        if (g.isBlack) continue;
        const rect = getKeyRect(g, keyRange.whiteCount, kbLeft, kbWidth, kbTop, kbH);
        const pressed = pressedKeys.get(g.midi);
        const pressDepth = pressed ? 4 : 0;

        ctx.save();
        if (pressed) {
          const isLeft = g.midi < 60;
          const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
          if (mode === 'grand') {
            grad.addColorStop(0, '#fde68a');
            grad.addColorStop(0.55, '#fef3c7');
            grad.addColorStop(1, '#f59e0b');
          } else if (isLeft) {
            grad.addColorStop(0, '#67e8f9');
            grad.addColorStop(0.6, '#2dd4bf');
            grad.addColorStop(1, '#0284c7');
          } else {
            grad.addColorStop(0, '#fef08a');
            grad.addColorStop(0.6, '#fbbf24');
            grad.addColorStop(1, '#ea580c');
          }
          ctx.fillStyle = grad;
        } else {
          const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
          grad.addColorStop(0, '#e7e5e4');
          grad.addColorStop(0.08, '#ffffff');
          grad.addColorStop(0.88, '#fafaf9');
          grad.addColorStop(1, '#d6d3d1');
          ctx.fillStyle = grad;
        }

        ctx.beginPath();
        ctx.roundRect(rect.x + 0.6, rect.y + pressDepth, rect.w - 1.2, rect.h - 2 - pressDepth, [
          0,
          0,
          4,
          4,
        ]);
        ctx.fill();

        // Key border & depressed inner shadow
        ctx.strokeStyle = pressed ? 'rgba(180, 83, 9, 0.45)' : 'rgba(41, 37, 36, 0.35)';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // Octave label on C keys
        if (g.octaveLabel) {
          ctx.fillStyle = pressed ? '#451a03' : '#78716c';
          ctx.font = `bold ${Math.max(8, Math.min(10, rect.w * 0.42))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(g.octaveLabel, rect.cx, rect.y + rect.h - 6);
        }
        ctx.restore();
      }

      // Draw Black Keys on top
      for (const g of keyRange.keys) {
        if (!g.isBlack) continue;
        const rect = getKeyRect(g, keyRange.whiteCount, kbLeft, kbWidth, kbTop, kbH);
        const pressed = pressedKeys.get(g.midi);
        const pressDepth = pressed ? 3 : 0;

        ctx.save();
        // Drop shadow on adjacent white keys
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = pressed ? 2 : 5;
        ctx.shadowOffsetY = pressed ? 1 : 3;

        const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
        if (pressed) {
          const isLeft = g.midi < 60;
          if (mode === 'grand') {
            grad.addColorStop(0, '#b45309');
            grad.addColorStop(0.5, '#f59e0b');
            grad.addColorStop(1, '#fde68a');
          } else if (isLeft) {
            grad.addColorStop(0, '#0369a1');
            grad.addColorStop(0.6, '#06b6d4');
            grad.addColorStop(1, '#67e8f9');
          } else {
            grad.addColorStop(0, '#c2410c');
            grad.addColorStop(0.6, '#f97316');
            grad.addColorStop(1, '#fde047');
          }
        } else {
          grad.addColorStop(0, '#292524');
          grad.addColorStop(0.15, '#1c1917');
          grad.addColorStop(0.85, '#0c0a09');
          grad.addColorStop(1, '#44403c');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(rect.x, rect.y + pressDepth, rect.w, rect.h - pressDepth, [0, 0, 3.5, 3.5]);
        ctx.fill();

        // Top glossy bevel highlight on black key
        ctx.shadowBlur = 0;
        ctx.fillStyle = pressed ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.12)';
        ctx.fillRect(rect.x + 2, rect.y + pressDepth + 2, Math.max(2, rect.w - 4), rect.h * 0.72);
        ctx.restore();
      }
    };

    const drawPedalHud = (
      ctx: CanvasRenderingContext2D,
      cw: number,
      _ch: number,
      damperAmt: number
    ) => {
      // Positioned in upper-right stage corner so high treble keys are never covered!
      const boxW = 98;
      const boxH = 50;
      const bx = cw - boxW - 10;
      const by = 8;

      ctx.save();
      ctx.fillStyle = 'rgba(15, 12, 10, 0.84)';
      ctx.strokeStyle = damperAmt > 0.3 ? 'rgba(251, 191, 36, 0.75)' : 'rgba(168, 162, 158, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 10);
      ctx.fill();
      ctx.stroke();

      // 3 Brass Pedals (Una Corda, Sostenuto, Damper)
      const xs = [bx + 22, bx + 54, bx + 86];
      for (let i = 0; i < 3; i++) {
        const isDamper = i === 2;
        const dip = isDamper ? damperAmt * 6 : 0;
        const px = xs[i];
        const py = by + 9 + dip;

        ctx.save();
        if (isDamper && damperAmt > 0.25) {
          ctx.shadowColor = '#fbbf24';
          ctx.shadowBlur = 12 * damperAmt;
        }
        const pGrad = ctx.createLinearGradient(px - 6, py, px + 6, py + 22);
        pGrad.addColorStop(0, isDamper && damperAmt > 0.25 ? '#fef08a' : '#d6a244');
        pGrad.addColorStop(0.5, isDamper && damperAmt > 0.25 ? '#fbbf24' : '#f3d078');
        pGrad.addColorStop(1, '#784e14');
        ctx.fillStyle = pGrad;

        ctx.beginPath();
        ctx.moveTo(px - 3, py);
        ctx.lineTo(px + 3, py);
        ctx.lineTo(px + 7, py + 20);
        ctx.quadraticCurveTo(px, py + 25, px - 7, py + 20);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Label
      ctx.fillStyle = damperAmt > 0.3 ? '#fde68a' : '#a8a29e';
      ctx.font = 'bold 9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(damperAmt > 0.3 ? '● ペダル ON' : 'ペダル OFF', bx + boxW * 0.5, by + boxH - 6);
      ctx.restore();
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [keyRange, timeline]);

  return (
    <div
      style={shellStyle}
      className="z-50 bg-stone-950 flex flex-col select-none overflow-hidden text-amber-50"
    >
      {/* Top Concert Replay Control Bar */}
      <div className="shrink-0 px-3 py-1.5 bg-gradient-to-r from-stone-950 via-stone-900 to-stone-950 border-b border-amber-500/30 flex items-center justify-between gap-2">
        {/* Title + Play/Pause/Restart */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="w-8 h-8 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-stone-950 flex items-center justify-center shrink-0 shadow-md active:scale-95"
            aria-label={isPlaying ? '一時停止' : '再生'}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleRestart}
            title="最初から再生"
            className="p-1.5 rounded-full bg-stone-800 hover:bg-stone-700 text-amber-200 shrink-0 active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <div className="min-w-0">
            <div className="text-[11px] font-black text-amber-100 truncate max-w-[140px] sm:max-w-[200px]">
              🎵 {recording.title}
            </div>
            <div className="text-[9.5px] text-amber-200/75 tabular-nums font-bold">
              {formatClock(elapsedMs)} / {formatClock(timeline.totalMs)}
            </div>
          </div>
        </div>

        {/* Interactive Seek Bar */}
        <div className="flex-1 max-w-[210px] flex items-center gap-2">
          <input
            type="range"
            min={0}
            max={timeline.totalMs}
            step={50}
            value={Math.min(timeline.totalMs, Math.round(elapsedMs))}
            onChange={(e) => handleSeek(Number(e.target.value))}
            className="w-full h-1.5 accent-amber-400 cursor-pointer"
            aria-label="再生位置"
          />
        </div>

        {/* Speed Selector (50% / 75% / 100%) */}
        <div className="flex items-center gap-0.5 bg-stone-800/90 rounded-full p-0.5 border border-stone-700 shrink-0">
          {[0.5, 0.75, 1.0].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => handleSpeedChange(s)}
              className={`px-2 py-0.5 rounded-full text-[10px] font-black transition-all ${
                speed === s
                  ? 'bg-amber-400 text-stone-950 shadow-2xs'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              {Math.round(s * 100)}%
            </button>
          ))}
        </div>

        {/* Visual Mode Toggle: Grand Piano (Hammer & Strings) vs Glowing Piano Roll */}
        <div className="flex items-center gap-0.5 bg-stone-800/90 rounded-full p-0.5 border border-amber-500/40 shrink-0">
          <button
            type="button"
            onClick={() => {
              playSfx('tap');
              setVisualMode('grand');
            }}
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black transition-all ${
              visualMode === 'grand'
                ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-stone-950 shadow-xs'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            ハンマー＆弦
          </button>
          <button
            type="button"
            onClick={() => {
              playSfx('tap');
              setVisualMode('roll');
            }}
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black transition-all ${
              visualMode === 'roll'
                ? 'bg-gradient-to-r from-sky-400 to-cyan-400 text-slate-950 shadow-xs'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            ピアノロール
          </button>
        </div>

        {/* BLE Output Toggle (only when PX-S1100 is connected) */}
        {bleConnected && (
          <button
            type="button"
            onClick={() =>
              handleTargetSwitch(outputTarget === 'piano' ? 'speaker' : 'piano')
            }
            className={`px-2 py-1 rounded-full text-[10px] font-black shrink-0 border ${
              outputTarget === 'piano'
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                : 'bg-sky-500/20 border-sky-400 text-sky-200'
            }`}
          >
            {outputTarget === 'piano' ? '🎹 本体' : '📱 スマホ'}
          </button>
        )}

        {/* Close */}
        <button
          type="button"
          onClick={() => {
            pausePlayback();
            onClose();
          }}
          className="p-1.5 rounded-full bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white shrink-0 active:scale-95"
          aria-label="閉じる"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main 60fps Piano Replay Canvas */}
      <div className="relative flex-1 w-full min-h-0 bg-stone-950">
        <canvas ref={canvasRef} className="block w-full h-full" />

        {isLoading && (
          <div className="absolute inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center">
            <div className="rounded-2xl bg-stone-900/95 border border-amber-400/40 px-4 py-2.5 flex items-center gap-2 text-xs font-extrabold text-amber-200 shadow-lg">
              <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
              グランドピアノ音源を読み込み中…
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
