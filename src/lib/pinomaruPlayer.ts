import { PinomaruSong } from '../data/pinomaruSongs';
import {
  ensureGrandPianoLoaded,
  getReadyGrandPiano,
  getSharedAudioContext,
  stopGrandPiano,
} from './grandPiano';

export interface PinomaruPlayOptions {
  sendMidi?: (status: number, data1: number, data2: number) => void;
  onLoadingChange?: (loading: boolean) => void;
  onProgress?: (ratio: number) => void;
  onEnded?: () => void;
}

/**
 * Plays Pinomaru's original piano compositions.
 * - When CASIO PX-S1100 is connected (`sendMidi` provided): streams real MIDI Note On/Off to the piano!
 * - When disconnected: waits for Salamander Grand Piano samples to finish loading before playing!
 */
export class PinomaruSongPlayer {
  private playToken = 0;
  private rafId: number | null = null;
  private schedulerId: number | null = null;
  private activeMidiNotes = new Set<number>();
  private lastSendMidi: ((status: number, data1: number, data2: number) => void) | null = null;
  private midiTimeouts: number[] = [];

  public async play(song: PinomaruSong, opts: PinomaruPlayOptions): Promise<void> {
    this.stop();
    const token = ++this.playToken;
    const useBle = Boolean(opts.sendMidi);
    this.lastSendMidi = opts.sendMidi ?? null;

    if (!useBle) {
      if (!getReadyGrandPiano()) {
        opts.onLoadingChange?.(true);
        await ensureGrandPianoLoaded(9000);
        if (token !== this.playToken) {
          opts.onLoadingChange?.(false);
          return;
        }
        opts.onLoadingChange?.(false);
      }
    }

    const ctx = getSharedAudioContext();
    if (!ctx || token !== this.playToken) {
      opts.onEnded?.();
      return;
    }

    const totalSec = Math.max(1, song.durationSec);

    if (useBle && opts.sendMidi) {
      const sendMidi = opts.sendMidi;
      const startPerf = performance.now() + 80;
      // Gentle sustain pedal for lyrical resonance on PX-S1100
      sendMidi(0xb0, 64, 90);

      for (const n of song.notes) {
        const onDelay = Math.max(0, startPerf + n.startSec * 1000 - performance.now());
        const offDelay = Math.max(
          onDelay + 40,
          startPerf + (n.startSec + n.durSec) * 1000 - performance.now()
        );

        const tOn = window.setTimeout(() => {
          if (token !== this.playToken) return;
          this.activeMidiNotes.add(n.midi);
          sendMidi(0x90, n.midi, n.vel);
        }, onDelay);

        const tOff = window.setTimeout(() => {
          if (token !== this.playToken) return;
          this.activeMidiNotes.delete(n.midi);
          sendMidi(0x80, n.midi, 0);
        }, offDelay);

        this.midiTimeouts.push(tOn, tOff);
      }

      const endTid = window.setTimeout(() => {
        if (token !== this.playToken) return;
        sendMidi(0xb0, 64, 0);
        this.stop();
        opts.onEnded?.();
      }, totalSec * 1000 + 200);
      this.midiTimeouts.push(endTid);

      const tick = () => {
        if (token !== this.playToken) return;
        const elapsed = (performance.now() - startPerf) / 1000;
        opts.onProgress?.(Math.max(0, Math.min(1, elapsed / totalSec)));
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
      return;
    }

    // Smartphone speaker playback with lookahead Web Audio scheduling
    const realPiano = getReadyGrandPiano();
    const startAudioTime = ctx.currentTime + 0.08;
    let nextIdx = 0;

    const scheduleChunk = () => {
      if (token !== this.playToken) return;
      const horizon = ctx.currentTime + 0.35;
      while (nextIdx < song.notes.length) {
        const n = song.notes[nextIdx];
        const when = startAudioTime + n.startSec;
        if (when > horizon) break;
        nextIdx++;

        if (realPiano) {
          try {
            realPiano.start({
              note: n.midi,
              velocity: n.vel,
              time: Math.max(ctx.currentTime, when),
              duration: n.durSec,
            });
          } catch {
            // ignore
          }
        } else {
          // Clean warm triangle fallback if offline
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const freq = 440 * Math.pow(2, (n.midi - 69) / 12);
          const t0 = Math.max(ctx.currentTime, when);
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t0);
          const amp = (n.vel / 127) * 0.16;
          gain.gain.setValueAtTime(0.0001, t0);
          gain.gain.linearRampToValueAtTime(amp, t0 + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + n.durSec + 0.12);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t0);
          osc.stop(t0 + n.durSec + 0.15);
        }
      }

      if (ctx.currentTime - startAudioTime >= totalSec + 0.15) {
        this.stop();
        opts.onEnded?.();
      }
    };

    scheduleChunk();
    this.schedulerId = window.setInterval(scheduleChunk, 80);

    const tick = () => {
      if (token !== this.playToken) return;
      const elapsed = ctx.currentTime - startAudioTime;
      opts.onProgress?.(Math.max(0, Math.min(1, elapsed / totalSec)));
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stop(): void {
    this.playToken++;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    for (const id of this.midiTimeouts) {
      clearTimeout(id);
    }
    this.midiTimeouts = [];

    if (this.lastSendMidi) {
      for (const note of this.activeMidiNotes) {
        this.lastSendMidi(0x80, note, 0);
      }
      this.lastSendMidi(0xb0, 64, 0);
      this.lastSendMidi = null;
    }
    this.activeMidiNotes.clear();
    stopGrandPiano();
  }
}
