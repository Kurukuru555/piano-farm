import { getSharedAudioContext } from './grandPiano';

let cachedNoiseBuffer: AudioBuffer | null = null;

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 1.2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

/**
 * Zero-latency Web Audio API GM Percussion Synthesizer (smartphone sound source).
 * Supports standard General MIDI Drum Map (C2=36 .. C3=48, plus 49 Crash / 51 Ride).
 */
export function playGmDrum(gmNote: number, velocity = 100): void {
  const ctx = getSharedAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const vel = Math.max(0.2, Math.min(1, velocity / 127));

  switch (gmNote) {
    case 36: // Bass Drum 1 (Kick)
    case 35: {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(155, now);
      osc.frequency.exponentialRampToValueAtTime(44, now + 0.11);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.28);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.75 * vel, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.34);
      break;
    }

    case 38: // Acoustic Snare
    case 40: { // Electric Snare
      // Snare noise snap
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1100, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.42 * vel, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      noise.connect(hp);
      hp.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.2);

      // Snare drum body tone
      const osc = ctx.createOscillator();
      const oGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(gmNote === 40 ? 225 : 195, now);
      osc.frequency.exponentialRampToValueAtTime(115, now + 0.09);
      oGain.gain.setValueAtTime(0.38 * vel, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(oGain);
      oGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
      break;
    }

    case 37: // Side Stick / Rim
    case 39: { // Hand Clap
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(gmNote === 37 ? 1800 : 1400, now);
      bp.Q.setValueAtTime(2.2, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.38 * vel, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (gmNote === 37 ? 0.055 : 0.15));
      noise.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.18);
      break;
    }

    case 42: // Closed Hi-Hat
    case 44: { // Pedal Hi-Hat
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(6800, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.28 * vel, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      noise.connect(hp);
      hp.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.075);
      break;
    }

    case 46: { // Open Hi-Hat
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(6000, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.28 * vel, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      noise.connect(hp);
      hp.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.38);
      break;
    }

    case 41: // Low Floor Tom
    case 43: // High Floor Tom
    case 45: // Low Tom
    case 47: { // Low-Mid / High Tom
      const startFreq =
        gmNote === 41 ? 110 : gmNote === 43 ? 135 : gmNote === 45 ? 165 : 205;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(startFreq * 0.56, now + 0.2);

      gain.gain.setValueAtTime(0.5 * vel, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.28);
      break;
    }

    case 48: // High Tom / Crash slot on C3
    case 49: // Crash Cymbal 1
    case 51: // Ride Cymbal 1
    default: {
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(4200, now);
      const gain = ctx.createGain();
      const dur = gmNote === 51 ? 0.42 : 0.72;
      gain.gain.setValueAtTime(0.32 * vel, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(hp);
      hp.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + dur + 0.05);
      break;
    }
  }
}
