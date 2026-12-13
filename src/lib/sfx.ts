// Cozy zero-dependency Web Audio synthesizer for game UI & reward sound effects

export type SfxKind =
  | 'tap'
  | 'plant'
  | 'harvest'
  | 'harvestPremium'
  | 'coin'
  | 'drink'
  | 'pet'
  | 'levelUp'
  | 'travel'
  | 'error';

const SFX_STORAGE_KEY = 'piano-farm-sfx-enabled-v1';

let sfxCtx: AudioContext | null = null;
let sfxEnabled = (() => {
  try {
    const saved = localStorage.getItem(SFX_STORAGE_KEY);
    return saved === null ? true : saved === 'true';
  } catch {
    return true;
  }
})();

export function isSfxEnabled(): boolean {
  return sfxEnabled;
}

export function setSfxEnabled(enabled: boolean): void {
  sfxEnabled = enabled;
  try {
    localStorage.setItem(SFX_STORAGE_KEY, String(enabled));
  } catch {
    // ignore
  }
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sfxCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    sfxCtx = new Ctx();
  }
  if (sfxCtx.state === 'suspended') {
    sfxCtx.resume().catch(() => {});
  }
  return sfxCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  options?: {
    type?: OscillatorType;
    gain?: number;
    endFreq?: number;
  }
): void {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const peak = options?.gain ?? 0.14;

  osc.type = options?.type ?? 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  if (options?.endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(options.endFreq, now + durationSec);
  }

  gain.gain.setValueAtTime(0.0008, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0005, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playSfx(kind: SfxKind): void {
  if (!sfxEnabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  switch (kind) {
    case 'tap':
      // Soft wooden marimba pop
      playTone(ctx, 520, 0, 0.055, { type: 'sine', gain: 0.09, endFreq: 660 });
      break;

    case 'plant':
      // Cute rising double-pop
      playTone(ctx, 392, 0, 0.08, { type: 'triangle', gain: 0.14 });
      playTone(ctx, 523.25, 0.065, 0.12, { type: 'triangle', gain: 0.15 });
      break;

    case 'harvest':
      // Bright C-E-G-C arpeggio
      playTone(ctx, 523.25, 0, 0.12, { type: 'triangle', gain: 0.14 });
      playTone(ctx, 659.25, 0.06, 0.12, { type: 'triangle', gain: 0.14 });
      playTone(ctx, 783.99, 0.12, 0.14, { type: 'triangle', gain: 0.15 });
      playTone(ctx, 1046.5, 0.18, 0.28, { type: 'sine', gain: 0.16 });
      break;

    case 'harvestPremium':
      // Sparkling deluxe harvest chime
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, idx) => {
        playTone(ctx, f, idx * 0.055, idx === 5 ? 0.42 : 0.16, {
          type: idx >= 3 ? 'sine' : 'triangle',
          gain: 0.14,
        });
      });
      break;

    case 'coin':
      // Crisp coin ring (B5 -> E6)
      playTone(ctx, 987.77, 0, 0.09, { type: 'sine', gain: 0.13 });
      playTone(ctx, 1318.51, 0.075, 0.24, { type: 'sine', gain: 0.15 });
      break;

    case 'drink':
      // Bubbly power-up chime
      [440, 554.37, 659.25, 880].forEach((f, idx) => {
        playTone(ctx, f, idx * 0.05, 0.15, { type: 'sine', gain: 0.12 });
      });
      break;

    case 'pet':
      // Cute bouncy mascot squeak
      playTone(ctx, 540, 0, 0.09, { type: 'sine', gain: 0.13, endFreq: 780 });
      playTone(ctx, 760, 0.08, 0.12, { type: 'sine', gain: 0.12, endFreq: 960 });
      break;

    case 'levelUp':
      // Celebratory fanfare
      playTone(ctx, 523.25, 0, 0.11, { type: 'triangle', gain: 0.15 });
      playTone(ctx, 659.25, 0.09, 0.11, { type: 'triangle', gain: 0.15 });
      playTone(ctx, 783.99, 0.18, 0.11, { type: 'triangle', gain: 0.15 });
      playTone(ctx, 1046.5, 0.27, 0.42, { type: 'triangle', gain: 0.18 });
      playTone(ctx, 1318.5, 0.27, 0.42, { type: 'sine', gain: 0.1 });
      break;

    case 'travel':
      // Adventure takeoff jingle
      [587.33, 739.99, 880, 1174.66].forEach((f, idx) => {
        playTone(ctx, f, idx * 0.075, idx === 3 ? 0.4 : 0.16, {
          type: 'triangle',
          gain: 0.14,
        });
      });
      break;

    case 'error':
      // Gentle soft low double-boop
      playTone(ctx, 260, 0, 0.09, { type: 'sine', gain: 0.12, endFreq: 210 });
      playTone(ctx, 200, 0.09, 0.12, { type: 'sine', gain: 0.1, endFreq: 170 });
      break;
  }
}
