import { PracticeRecording, RecordedMidiEvent } from '../types/game';
import {
  ensureGrandPianoLoaded,
  getReadyGrandPiano,
  getSharedAudioContext,
  stopGrandPiano,
} from './grandPiano';

export type PlaybackToneId = 'piano' | 'epiano' | 'musicbox' | 'harpsichord' | 'chiptune';

export const PLAYBACK_TONES: Array<{ id: PlaybackToneId; label: string; emoji: string }> = [
  { id: 'piano', label: 'ピアノ', emoji: '🎹' },
  { id: 'epiano', label: 'エレピ', emoji: '✨' },
  { id: 'musicbox', label: 'オルゴール', emoji: '🎶' },
  { id: 'harpsichord', label: 'チェンバロ', emoji: '🎻' },
  { id: 'chiptune', label: '8bit', emoji: '👾' },
];

export interface ReplayNoteSpan {
  note: number;
  velocity: number;
  startMs: number;
  endMs: number;
}

export interface ReplayDamperSpan {
  startMs: number;
  endMs: number;
}

export interface ReplayTimeline {
  totalMs: number;
  keySpans: ReplayNoteSpan[]; // Physical key press intervals (noteOn -> noteOff)
  soundSpans: ReplayNoteSpan[]; // Audible string vibration intervals (with damper sustain)
  damperSpans: ReplayDamperSpan[];
  minNote: number;
  maxNote: number;
}

export interface PlaybackOptions {
  startOffsetMs?: number;
  speed?: number; // 0.5 | 0.75 | 1.0
  onTimeUpdate?: (elapsedMs: number) => void;
  onLoadingChange?: (loading: boolean) => void;
}

/**
 * Builds physical key-press spans, damper-sustained string vibration spans, and
 * pedal spans from raw recorded MIDI events for 60fps piano replay visualization.
 */
export function buildReplayTimeline(recording: PracticeRecording): ReplayTimeline {
  const sorted = [...recording.events].sort((a, b) => a.offsetMs - b.offsetMs);
  const totalMs = Math.max(800, recording.durationMs);

  const keySpans: ReplayNoteSpan[] = [];
  const activeKey = new Map<number, { startMs: number; velocity: number }>();

  const damperSpans: ReplayDamperSpan[] = [];
  let damperStartMs: number | null = null;

  let minNote = 108;
  let maxNote = 21;

  for (const ev of sorted) {
    const t = Math.max(0, ev.offsetMs);
    if (ev.type === 'noteOn' && ev.note !== undefined) {
      if (ev.note < minNote) minNote = ev.note;
      if (ev.note > maxNote) maxNote = ev.note;
      const prev = activeKey.get(ev.note);
      if (prev) {
        keySpans.push({
          note: ev.note,
          velocity: prev.velocity,
          startMs: prev.startMs,
          endMs: Math.max(prev.startMs + 35, t - 5),
        });
      }
      activeKey.set(ev.note, { startMs: t, velocity: ev.velocity ?? 80 });
    } else if (ev.type === 'noteOff' && ev.note !== undefined) {
      const prev = activeKey.get(ev.note);
      if (prev) {
        activeKey.delete(ev.note);
        keySpans.push({
          note: ev.note,
          velocity: prev.velocity,
          startMs: prev.startMs,
          endMs: Math.max(prev.startMs + 45, t),
        });
      }
    } else if (ev.type === 'damper') {
      const pressed = Boolean(ev.pressed);
      if (pressed && damperStartMs === null) {
        damperStartMs = t;
      } else if (!pressed && damperStartMs !== null) {
        damperSpans.push({ startMs: damperStartMs, endMs: Math.max(damperStartMs + 30, t) });
        damperStartMs = null;
      }
    }
  }

  for (const [note, info] of activeKey.entries()) {
    keySpans.push({
      note,
      velocity: info.velocity,
      startMs: info.startMs,
      endMs: Math.max(info.startMs + 120, Math.min(totalMs, info.startMs + 1500)),
    });
  }
  if (damperStartMs !== null) {
    damperSpans.push({ startMs: damperStartMs, endMs: totalMs });
  }

  const scheduled = buildScheduledNotes(recording.events, totalMs);
  const soundSpans: ReplayNoteSpan[] = scheduled.map((s) => ({
    note: s.note,
    velocity: s.velocity,
    startMs: s.startSec * 1000,
    endMs: s.endSec * 1000,
  }));

  keySpans.sort((a, b) => a.startMs - b.startMs);

  if (minNote > maxNote) {
    minNote = 48;
    maxNote = 72;
  }

  return {
    totalMs,
    keySpans,
    soundSpans,
    damperSpans,
    minNote,
    maxNote,
  };
}

interface ScheduledNote {
  note: number;
  velocity: number;
  startSec: number;
  endSec: number;
}

/**
 * Converts raw recorded MIDI events (noteOn / noteOff / damper CC#64) into exact
 * [startSec, endSec] spans with accurate damper pedal sustain handling.
 */
function buildScheduledNotes(events: RecordedMidiEvent[], totalDurationMs: number): ScheduledNote[] {
  const sorted = [...events].sort((a, b) => a.offsetMs - b.offsetMs);
  const result: ScheduledNote[] = [];
  const totalSec = Math.max(0.5, totalDurationMs / 1000);

  // Active notes currently sounding: note -> { startSec, velocity, keyReleased }
  const active = new Map<
    number,
    { startSec: number; velocity: number; keyReleased: boolean }
  >();
  let damperDown = false;

  const finishNote = (note: number, endSec: number) => {
    const info = active.get(note);
    if (!info) return;
    active.delete(note);
    const clampedEnd = Math.max(info.startSec + 0.04, Math.min(info.startSec + 4.5, endSec));
    result.push({
      note,
      velocity: info.velocity,
      startSec: info.startSec,
      endSec: clampedEnd,
    });
  };

  for (const ev of sorted) {
    const sec = Math.max(0, ev.offsetMs / 1000);

    if (ev.type === 'noteOn' && ev.note !== undefined) {
      // Re-striking the same key terminates its previous sound cleanly
      if (active.has(ev.note)) {
        finishNote(ev.note, Math.max(sec - 0.005, 0));
      }
      active.set(ev.note, {
        startSec: sec,
        velocity: ev.velocity ?? 80,
        keyReleased: false,
      });
    } else if (ev.type === 'noteOff' && ev.note !== undefined) {
      const info = active.get(ev.note);
      if (info) {
        if (damperDown) {
          info.keyReleased = true;
        } else {
          finishNote(ev.note, sec);
        }
      }
    } else if (ev.type === 'damper') {
      damperDown = Boolean(ev.pressed);
      if (!damperDown) {
        for (const [note, info] of Array.from(active.entries())) {
          if (info.keyReleased) {
            finishNote(note, sec);
          }
        }
      }
    }
  }

  // Close any lingering notes at the end of the recording
  for (const note of Array.from(active.keys())) {
    finishNote(note, totalSec);
  }

  result.sort((a, b) => a.startSec - b.startSec);
  return result;
}

/**
 * Hardware-clock (AudioContext.currentTime) lookahead polyphonic piano playback engine.
 * Eliminates setTimeout jitter so chords, rhythm, and damper sustain play back with sub-ms accuracy.
 */
export class MidiPlaybackEngine {
  private ctx: AudioContext | null = null;
  private schedulerId: number | null = null;
  private rafId: number | null = null;
  private activeNodes: Array<{ stop: () => void }> = [];
  private midiTimers: number[] = [];
  private activeMidiNotes = new Set<number>();
  private activeSendMidi: ((bytes: number[]) => void) | null = null;
  private isPlaying = false;
  private currentTone: PlaybackToneId = 'piano';

  public setTone(tone: PlaybackToneId): void {
    this.currentTone = tone;
  }

  private ensureContext(): AudioContext | null {
    this.ctx = getSharedAudioContext();
    return this.ctx;
  }

  private scheduleNote(
    ctx: AudioContext,
    item: ScheduledNote,
    originAudioTime: number
  ): void {
    const tone = this.currentTone;
    const startTime = originAudioTime + item.startSec;
    const endTime = originAudioTime + item.endSec;

    // Use real Salamander Grand Piano samples when tone is 'piano' and loaded
    if (tone === 'piano') {
      const realPiano = getReadyGrandPiano();
      if (realPiano) {
        realPiano.start({
          note: item.note,
          velocity: Math.max(18, Math.min(127, item.velocity)),
          time: startTime,
          duration: Math.max(0.08, endTime - startTime),
        });
        return;
      }
    }

    const releaseSec =
      tone === 'musicbox' ? 0.55 : tone === 'chiptune' ? 0.04 : tone === 'harpsichord' ? 0.09 : 0.16;
    const stopTime = endTime + releaseSec + 0.06;

    const freq = 440 * Math.pow(2, (item.note - 69) / 12);
    const velNorm = Math.max(0.15, Math.min(1, item.velocity / 127));
    const peakGain =
      (tone === 'chiptune' ? 0.14 : tone === 'harpsichord' ? 0.16 : 0.22) * velNorm;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc2Gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    if (tone === 'piano') {
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, startTime);
      osc2Gain.gain.setValueAtTime(0.22, startTime);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(7500, freq * 6 + item.velocity * 24), startTime);
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(380, freq * 2.0),
        Math.max(startTime + 0.15, endTime)
      );
    } else if (tone === 'epiano') {
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 4, startTime);
      osc2Gain.gain.setValueAtTime(0.28 * velNorm, startTime);
      osc2Gain.gain.exponentialRampToValueAtTime(0.005, startTime + 0.18);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(6000, freq * 5 + 1200), startTime);
    } else if (tone === 'musicbox') {
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq * 2, startTime);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 5.5, startTime);
      osc2Gain.gain.setValueAtTime(0.18, startTime);
      osc2Gain.gain.exponentialRampToValueAtTime(0.002, startTime + 0.22);
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(280, startTime);
    } else if (tone === 'harpsichord') {
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(freq * 2, startTime);
      osc2Gain.gain.setValueAtTime(0.32, startTime);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(Math.min(5500, freq * 3.5), startTime);
      filter.Q.setValueAtTime(0.9, startTime);
    } else {
      // chiptune (8bit)
      osc1.type = 'square';
      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 0.5, startTime);
      osc2Gain.gain.setValueAtTime(0.35, startTime);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(4800, startTime);
    }

    const attackSec = tone === 'chiptune' || tone === 'musicbox' ? 0.004 : 0.009;
    const sustainRatio =
      tone === 'chiptune' ? 0.65 : tone === 'musicbox' ? 0.12 : tone === 'harpsichord' ? 0.25 : 0.36;
    const sustainGain = Math.max(0.006, peakGain * sustainRatio);

    env.gain.setValueAtTime(0.0005, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + attackSec);
    const decayTarget = Math.min(endTime, startTime + (tone === 'musicbox' ? 0.35 : 0.45));
    if (decayTarget > startTime + attackSec + 0.01) {
      env.gain.exponentialRampToValueAtTime(sustainGain, decayTarget);
    }
    env.gain.setValueAtTime(Math.max(0.001, sustainGain * 0.85), endTime);
    env.gain.exponentialRampToValueAtTime(0.0004, endTime + releaseSec);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(env);
    env.connect(ctx.destination);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(stopTime);
    osc2.stop(stopTime);

    const nodeHandle = {
      stop: () => {
        try {
          const t = ctx.currentTime;
          env.gain.cancelScheduledValues(t);
          env.gain.setValueAtTime(Math.max(0.0005, env.gain.value), t);
          env.gain.exponentialRampToValueAtTime(0.0003, t + 0.03);
          osc1.stop(t + 0.04);
          osc2.stop(t + 0.04);
        } catch {
          // Already stopped
        }
      },
    };
    this.activeNodes.push(nodeHandle);

    osc1.onended = () => {
      const idx = this.activeNodes.indexOf(nodeHandle);
      if (idx >= 0) this.activeNodes.splice(idx, 1);
    };
  }

  public play(
    recording: PracticeRecording,
    tone: PlaybackToneId,
    onProgress: (ratio: number) => void,
    onEnded: () => void,
    sendMidi?: (bytes: number[]) => void,
    options?: PlaybackOptions
  ): void {
    this.stop();
    this.currentTone = tone;

    const speed = Math.max(0.25, Math.min(2.0, options?.speed ?? 1.0));
    const totalMs = Math.max(600, recording.durationMs);
    const startOffsetMs = Math.max(0, Math.min(totalMs - 50, options?.startOffsetMs ?? 0));
    const onTimeUpdate = options?.onTimeUpdate;
    const onLoadingChange = options?.onLoadingChange;

    // If sendMidi is provided, play directly on the connected PX-S1100 piano!
    if (sendMidi) {
      this.isPlaying = true;
      this.activeSendMidi = sendMidi;
      const startPerf = performance.now();
      const remainingScaledMs = (totalMs - startOffsetMs) / speed;

      // Apply damper state active at startOffsetMs
      let damperAtStart = false;
      for (const ev of recording.events) {
        if (ev.offsetMs <= startOffsetMs && ev.type === 'damper') {
          damperAtStart = Boolean(ev.pressed);
        }
      }
      if (damperAtStart) {
        sendMidi([0xb0, 64, 127]);
      }

      for (const ev of recording.events) {
        if (ev.offsetMs < startOffsetMs) continue;
        const delayMs = Math.max(0, (ev.offsetMs - startOffsetMs) / speed);
        const tid = window.setTimeout(() => {
          if (!this.isPlaying) return;
          if (ev.type === 'noteOn' && ev.note !== undefined) {
            sendMidi([0x90, ev.note & 0x7f, (ev.velocity ?? 80) & 0x7f]);
            this.activeMidiNotes.add(ev.note);
          } else if (ev.type === 'noteOff' && ev.note !== undefined) {
            sendMidi([0x80, ev.note & 0x7f, 0]);
            this.activeMidiNotes.delete(ev.note);
          } else if (ev.type === 'damper') {
            sendMidi([0xb0, 64, (ev.value ?? (ev.pressed ? 127 : 0)) & 0x7f]);
          }
        }, delayMs);
        this.midiTimers.push(tid);
      }

      const tick = () => {
        if (!this.isPlaying) return;
        const elapsedMs = Math.min(
          totalMs,
          startOffsetMs + (performance.now() - startPerf) * speed
        );
        const ratio = Math.min(1, elapsedMs / totalMs);
        onProgress(ratio);
        onTimeUpdate?.(elapsedMs);
        if (ratio < 1) this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);

      const endTid = window.setTimeout(() => {
        this.stop();
        onProgress(0);
        onTimeUpdate?.(totalMs);
        onEnded();
      }, remainingScaledMs + 300);
      this.midiTimers.push(endTid);
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    const startPlayback = () => {
      if (!this.isPlaying) return;
      onLoadingChange?.(false);
      const rawNotes = buildScheduledNotes(recording.events, totalMs);
      const startOffsetSec = startOffsetMs / 1000;
      const notes: ScheduledNote[] = rawNotes
        .filter((n) => n.startSec >= startOffsetSec - 0.02)
        .map((n) => ({
          note: n.note,
          velocity: n.velocity,
          startSec: Math.max(0, (n.startSec - startOffsetSec) / speed),
          endSec: Math.max(0.05, (n.endSec - startOffsetSec) / speed),
        }));

      const totalSec = Math.max(0.6, totalMs / 1000);
      const remainingScaledSec = Math.max(
        0.1,
        (totalSec - startOffsetSec) / speed,
        notes.length > 0 ? notes[notes.length - 1].endSec + 0.15 : 0.1
      );

      const startLeadSec = 0.06;
      const originAudioTime = ctx.currentTime + startLeadSec;
      const lookaheadSec = 0.25;
      let nextIdx = 0;

      const scheduleBatch = () => {
        if (!this.isPlaying) return;
        const horizon = ctx.currentTime + lookaheadSec;
        while (nextIdx < notes.length && originAudioTime + notes[nextIdx].startSec <= horizon) {
          this.scheduleNote(ctx, notes[nextIdx], originAudioTime);
          nextIdx++;
        }

        if (ctx.currentTime >= originAudioTime + remainingScaledSec + 0.15) {
          this.stop();
          onProgress(0);
          onTimeUpdate?.(totalMs);
          onEnded();
        }
      };

      scheduleBatch();
      this.schedulerId = window.setInterval(scheduleBatch, 25);

      const updateProgress = () => {
        if (!this.isPlaying) return;
        const wallElapsedSec = Math.max(0, ctx.currentTime - originAudioTime);
        const recElapsedMs = Math.min(totalMs, startOffsetMs + wallElapsedSec * speed * 1000);
        const ratio = Math.min(1, recElapsedMs / totalMs);
        onProgress(ratio);
        onTimeUpdate?.(recElapsedMs);
        if (ratio < 1) {
          this.rafId = window.requestAnimationFrame(updateProgress);
        }
      };
      this.rafId = window.requestAnimationFrame(updateProgress);
    };

    this.isPlaying = true;
    if (tone === 'piano' && !getReadyGrandPiano()) {
      onLoadingChange?.(true);
      void ensureGrandPianoLoaded(8000).then(() => {
        if (this.isPlaying) startPlayback();
        else onLoadingChange?.(false);
      });
    } else {
      startPlayback();
    }
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    for (const n of this.activeNodes) {
      n.stop();
    }
    this.activeNodes = [];
    stopGrandPiano();
    for (const tid of this.midiTimers) {
      window.clearTimeout(tid);
    }
    this.midiTimers = [];
    if (this.activeSendMidi) {
      for (const note of this.activeMidiNotes) {
        this.activeSendMidi([0x80, note & 0x7f, 0]);
      }
      this.activeSendMidi([0xb0, 64, 0]);
      this.activeSendMidi([0xb0, 123, 0]);
    }
    this.activeMidiNotes.clear();
    this.activeSendMidi = null;
  }
}

function encodeVarLen(value: number): number[] {
  let v = Math.max(0, Math.floor(value));
  const bytes = [v & 0x7f];
  v >>= 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return bytes;
}

/**
 * Exports a PracticeRecording into a Standard MIDI File (.mid, Format 0, 120 BPM, 480 TPQN).
 */
export function exportRecordingToSmf(recording: PracticeRecording): Blob {
  const TICKS_PER_QUARTER = 480;
  const TICKS_PER_MS = TICKS_PER_QUARTER / 500;

  const trackBytes: number[] = [];
  // Set Tempo Meta Event: 120 BPM (500,000 us/quarter)
  trackBytes.push(0x00, 0xff, 0x51, 0x03, 0x07, 0xa1, 0x20);

  const sorted: RecordedMidiEvent[] = [...recording.events].sort(
    (a, b) => a.offsetMs - b.offsetMs
  );

  let lastTick = 0;
  for (const ev of sorted) {
    const tick = Math.round(ev.offsetMs * TICKS_PER_MS);
    const delta = Math.max(0, tick - lastTick);
    lastTick = tick;

    if (ev.type === 'noteOn' && ev.note !== undefined) {
      trackBytes.push(...encodeVarLen(delta), 0x90, ev.note & 0x7f, (ev.velocity ?? 80) & 0x7f);
    } else if (ev.type === 'noteOff' && ev.note !== undefined) {
      trackBytes.push(...encodeVarLen(delta), 0x80, ev.note & 0x7f, 0x00);
    } else if (ev.type === 'damper') {
      trackBytes.push(...encodeVarLen(delta), 0xb0, 64, (ev.value ?? (ev.pressed ? 127 : 0)) & 0x7f);
    }
  }

  trackBytes.push(0x00, 0xff, 0x2f, 0x00);

  const len = trackBytes.length;
  const header = [
    0x4d, 0x54, 0x68, 0x64,
    0x00, 0x00, 0x00, 0x06,
    0x00, 0x00,
    0x00, 0x01,
    (TICKS_PER_QUARTER >> 8) & 0xff,
    TICKS_PER_QUARTER & 0xff,
    0x4d, 0x54, 0x72, 0x6b,
    (len >> 24) & 0xff,
    (len >> 16) & 0xff,
    (len >> 8) & 0xff,
    len & 0xff,
  ];

  return new Blob([new Uint8Array([...header, ...trackBytes])], {
    type: 'audio/midi',
  });
}

export function downloadRecordingAsMidi(recording: PracticeRecording): void {
  const blob = exportRecordingToSmf(recording);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = recording.title.replace(/[\\/:*?"<>|]/g, '_');
  a.href = url;
  a.download = `${safeName || 'piano-recording'}.mid`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
