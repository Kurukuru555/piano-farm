import { SavedScore, ScoreNote } from '../types/game';
import {
  ensureGrandPianoLoaded,
  getReadyGrandPiano,
  getSharedAudioContext,
  stopGrandPiano,
} from './grandPiano';

export type HandFilter = 'both' | 'right' | 'left';
export type OutputTarget = 'piano' | 'speaker';

export interface ScorePlayOptions {
  speedRatio: number; // 0.5 .. 1.2
  handFilter: HandFilter;
  startMeasure: number;
  endMeasure: number;
  loop: boolean;
  outputTarget: OutputTarget;
  sendMidi?: (bytes: number[]) => void;
  onProgress?: (info: { ratio: number; currentMeasure: number }) => void;
  onEnded?: () => void;
}

/**
 * Plays a SavedScore either directly on a connected CASIO PX-S1100 (BLE-MIDI OUT)
 * or via the built-in Web Audio piano synthesizer, supporting tempo scaling,
 * hand filtering (both/right/left), and measure A-B looping.
 */
export class ScorePlaybackEngine {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private timers: number[] = [];
  private rafId: number | null = null;
  private activeMidiNotes = new Set<number>();
  private activeSendMidi: ((bytes: number[]) => void) | null = null;
  private activeAudioNodes: Array<{ stop: () => void }> = [];

  private ensureContext(): AudioContext | null {
    this.ctx = getSharedAudioContext();
    return this.ctx;
  }

  private playWebAudioNote(midi: number, velocity: number, durationSec: number): void {
    const realPiano = getReadyGrandPiano();
    if (realPiano) {
      realPiano.start({
        note: midi,
        velocity: Math.max(18, Math.min(127, velocity)),
        duration: Math.max(0.08, Math.min(3.8, durationSec)),
      });
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const peak = Math.max(0.03, Math.min(0.22, (velocity / 127) * 0.22));
    const dur = Math.max(0.08, Math.min(3.5, durationSec));

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc2Gain = ctx.createGain();
    const env = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);
    osc2Gain.gain.setValueAtTime(0.2, now);

    env.gain.setValueAtTime(0.0006, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.01);
    env.gain.exponentialRampToValueAtTime(Math.max(0.001, peak * 0.35), now + Math.min(dur, 0.4));
    env.gain.exponentialRampToValueAtTime(0.0005, now + dur + 0.14);

    osc1.connect(env);
    osc2.connect(osc2Gain);
    osc2Gain.connect(env);
    env.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.18);
    osc2.stop(now + dur + 0.18);

    const handle = {
      stop: () => {
        try {
          osc1.stop();
          osc2.stop();
        } catch {
          // ignore
        }
      },
    };
    this.activeAudioNodes.push(handle);
    osc1.onended = () => {
      const idx = this.activeAudioNodes.indexOf(handle);
      if (idx >= 0) this.activeAudioNodes.splice(idx, 1);
    };
  }

  public play(score: SavedScore, opts: ScorePlayOptions): void {
    this.stop();

    const startM = Math.max(1, Math.min(score.totalMeasures, opts.startMeasure));
    const endM = Math.max(startM, Math.min(score.totalMeasures, opts.endMeasure));

    const filtered: ScoreNote[] = score.notes.filter((n) => {
      if (n.measure < startM || n.measure > endM) return false;
      if (opts.handFilter !== 'both' && n.hand !== opts.handFilter) return false;
      return true;
    });

    if (filtered.length === 0) {
      opts.onEnded?.();
      return;
    }

    this.isPlaying = true;
    const usePiano = opts.outputTarget === 'piano' && Boolean(opts.sendMidi);
    this.activeSendMidi = usePiano ? opts.sendMidi! : null;

    if (!usePiano) {
      this.ensureContext();
    }

    const effectiveBpm = Math.max(30, score.bpm * opts.speedRatio);
    const msPerBeat = 60000 / effectiveBpm;
    const rangeStartBeat = (startM - 1) * score.beatsPerMeasure;
    const rangeEndBeat = endM * score.beatsPerMeasure;
    const totalRangeMs = Math.max(600, (rangeEndBeat - rangeStartBeat) * msPerBeat);

    const schedulePass = () => {
      if (!this.isPlaying) return;
      const passStartPerf = performance.now();

      for (const note of filtered) {
        const relBeat = Math.max(0, note.startBeat - rangeStartBeat);
        const startMs = relBeat * msPerBeat;
        const durMs = Math.max(70, note.durationBeats * msPerBeat * 0.94);

        const onTimer = window.setTimeout(() => {
          if (!this.isPlaying) return;
          if (usePiano && opts.sendMidi) {
            opts.sendMidi([0x90, note.midi & 0x7f, note.velocity & 0x7f]);
            this.activeMidiNotes.add(note.midi);
          } else {
            this.playWebAudioNote(note.midi, note.velocity, durMs / 1000);
          }
        }, startMs);
        this.timers.push(onTimer);

        if (usePiano && opts.sendMidi) {
          const offTimer = window.setTimeout(() => {
            if (!this.isPlaying) return;
            opts.sendMidi!([0x80, note.midi & 0x7f, 0]);
            this.activeMidiNotes.delete(note.midi);
          }, startMs + durMs);
          this.timers.push(offTimer);
        }
      }

      const updateUi = () => {
        if (!this.isPlaying) return;
        const elapsed = performance.now() - passStartPerf;
        const ratio = Math.min(1, elapsed / totalRangeMs);
        const currentBeat = rangeStartBeat + elapsed / msPerBeat;
        const currentMeasure = Math.min(
          endM,
          Math.max(startM, Math.floor(currentBeat / score.beatsPerMeasure) + 1)
        );
        opts.onProgress?.({ ratio, currentMeasure });
        if (ratio < 1) {
          this.rafId = window.requestAnimationFrame(updateUi);
        }
      };
      this.rafId = window.requestAnimationFrame(updateUi);

      const endTimer = window.setTimeout(() => {
        if (!this.isPlaying) return;
        if (opts.loop) {
          // Clear previous pass timers and restart loop cleanly
          this.timers = [];
          schedulePass();
        } else {
          this.stop();
          opts.onProgress?.({ ratio: 0, currentMeasure: startM });
          opts.onEnded?.();
        }
      }, totalRangeMs + 150);
      this.timers.push(endTimer);
    };

    if (!usePiano && !getReadyGrandPiano()) {
      void ensureGrandPianoLoaded(3500).then(() => {
        if (this.isPlaying) schedulePass();
      });
    } else {
      schedulePass();
    }
  }

  public stop(): void {
    this.isPlaying = false;
    for (const tid of this.timers) {
      window.clearTimeout(tid);
    }
    this.timers = [];
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.activeSendMidi) {
      for (const midi of this.activeMidiNotes) {
        this.activeSendMidi([0x80, midi & 0x7f, 0]);
      }
      // Send All Notes Off (CC#123) for safety
      this.activeSendMidi([0xb0, 123, 0]);
    }
    this.activeMidiNotes.clear();
    this.activeSendMidi = null;

    for (const n of this.activeAudioNodes) {
      n.stop();
    }
    this.activeAudioNodes = [];
    stopGrandPiano();
  }
}
