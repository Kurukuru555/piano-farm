import { getSharedAudioContext } from './grandPiano';

/**
 * Crisp wooden drumstick count-in click ("1 - 2 - 3 - 4").
 */
export function playDrumStick(accent = false): void {
  const ctx = getSharedAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Short filtered noise burst for woody attack
  const bufSize = Math.floor(ctx.sampleRate * 0.03);
  const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.16));
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(accent ? 2600 : 2100, now);
  filter.Q.setValueAtTime(4.5, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(accent ? 0.55 : 0.42, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(now);

  // Resonant wooden stick body tone
  const osc = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(accent ? 1680 : 1380, now);
  osc.frequency.exponentialRampToValueAtTime(accent ? 1150 : 940, now + 0.035);

  bodyGain.gain.setValueAtTime(accent ? 0.28 : 0.2, now);
  bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

  osc.connect(bodyGain);
  bodyGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.045);
}

interface AccompChord {
  bass: number; // MIDI note (36..55)
  chord: number[]; // MIDI triad/tetrad (48..67)
}

const CHORD_C: AccompChord = { bass: 48, chord: [52, 55, 60] };
const CHORD_G: AccompChord = { bass: 43, chord: [50, 55, 59] };
const CHORD_G7: AccompChord = { bass: 43, chord: [50, 53, 59] };
const CHORD_F: AccompChord = { bass: 41, chord: [48, 53, 57] };
const CHORD_Am: AccompChord = { bass: 45, chord: [48, 52, 57] };
const CHORD_Em: AccompChord = { bass: 40, chord: [47, 52, 55] };
const CHORD_Dm: AccompChord = { bass: 50, chord: [53, 57, 62] };
const CHORD_E7: AccompChord = { bass: 40, chord: [47, 50, 56] };
const CHORD_D: AccompChord = { bass: 50, chord: [54, 57, 62] };
const CHORD_D7: AccompChord = { bass: 50, chord: [54, 57, 60] };
const CHORD_A: AccompChord = { bass: 45, chord: [49, 52, 57] };
const CHORD_Bm: AccompChord = { bass: 47, chord: [50, 54, 59] };
const CHORD_Fsm: AccompChord = { bass: 42, chord: [49, 54, 57] };
const CHORD_Fs: AccompChord = { bass: 42, chord: [49, 54, 58] };
const CHORD_Cs7: AccompChord = { bass: 49, chord: [53, 56, 59] };

const CHORD_Csm: AccompChord = { bass: 49, chord: [52, 56, 61] };
const CHORD_Gs7: AccompChord = { bass: 44, chord: [51, 54, 60] };
const CHORD_Eb: AccompChord = { bass: 39, chord: [51, 55, 58] };
const CHORD_Ab: AccompChord = { bass: 44, chord: [51, 56, 60] };
const CHORD_Bb7: AccompChord = { bass: 46, chord: [53, 56, 62] };
const CHORD_Cm: AccompChord = { bass: 48, chord: [51, 55, 60] };
const CHORD_Fm: AccompChord = { bass: 41, chord: [48, 53, 56] };

interface SongAccompSpec {
  beatsPerChord: number;
  progression: AccompChord[];
  style: 'warm' | 'march' | 'waltz' | 'ballad';
}

const SONG_ACCOMP: Record<string, SongAccompSpec> = {
  twinkle: {
    beatsPerChord: 2,
    progression: [CHORD_C, CHORD_C, CHORD_F, CHORD_C, CHORD_F, CHORD_C, CHORD_G7, CHORD_C],
    style: 'warm',
  },
  frog: {
    beatsPerChord: 2,
    progression: [CHORD_C, CHORD_C, CHORD_G7, CHORD_C, CHORD_C, CHORD_F, CHORD_G7, CHORD_C],
    style: 'march',
  },
  tulip: {
    beatsPerChord: 2,
    progression: [CHORD_C, CHORD_C, CHORD_C, CHORD_C, CHORD_G7, CHORD_C, CHORD_G7, CHORD_C],
    style: 'march',
  },
  butterfly: {
    beatsPerChord: 2,
    progression: [CHORD_C, CHORD_G7, CHORD_C, CHORD_C, CHORD_C, CHORD_G7, CHORD_C, CHORD_C],
    style: 'warm',
  },
  bee: {
    beatsPerChord: 2,
    progression: [CHORD_C, CHORD_G7, CHORD_C, CHORD_G7, CHORD_C, CHORD_G7, CHORD_C, CHORD_C],
    style: 'march',
  },
  ode_to_joy: {
    beatsPerChord: 2,
    progression: [CHORD_C, CHORD_G, CHORD_C, CHORD_G, CHORD_C, CHORD_G, CHORD_F, CHORD_G7],
    style: 'ballad',
  },
  saints: {
    beatsPerChord: 4,
    progression: [CHORD_C, CHORD_C, CHORD_C, CHORD_G7, CHORD_C, CHORD_F, CHORD_C, CHORD_G7],
    style: 'march',
  },
  minuet: {
    beatsPerChord: 3,
    progression: [CHORD_C, CHORD_C, CHORD_F, CHORD_C, CHORD_F, CHORD_C, CHORD_G7, CHORD_C],
    style: 'waltz',
  },
  happy_birthday: {
    beatsPerChord: 3,
    progression: [CHORD_G, CHORD_D7, CHORD_D7, CHORD_G, CHORD_G, CHORD_C, CHORD_G, CHORD_D7],
    style: 'waltz',
  },
  jingle_bells: {
    beatsPerChord: 2,
    progression: [CHORD_C, CHORD_C, CHORD_C, CHORD_C, CHORD_F, CHORD_C, CHORD_G7, CHORD_C],
    style: 'march',
  },
  sakura: {
    beatsPerChord: 2,
    progression: [CHORD_Am, CHORD_Am, CHORD_Am, CHORD_F, CHORD_Am, CHORD_E7, CHORD_Am, CHORD_Am],
    style: 'ballad',
  },
  fur_elise: {
    beatsPerChord: 3,
    progression: [CHORD_Am, CHORD_E7, CHORD_Am, CHORD_C, CHORD_G, CHORD_Am, CHORD_E7, CHORD_Am],
    style: 'waltz',
  },
  turkish_march: {
    beatsPerChord: 2,
    progression: [CHORD_Am, CHORD_E7, CHORD_Am, CHORD_C, CHORD_G, CHORD_C, CHORD_E7, CHORD_Am],
    style: 'march',
  },
  flea_waltz: {
    beatsPerChord: 2,
    progression: [CHORD_Fs, CHORD_Fs, CHORD_Cs7, CHORD_Cs7, CHORD_Cs7, CHORD_Cs7, CHORD_Fs, CHORD_Fs],
    style: 'march',
  },
  canon: {
    beatsPerChord: 2,
    progression: [CHORD_D, CHORD_A, CHORD_Bm, CHORD_Fsm, CHORD_G, CHORD_D, CHORD_G, CHORD_A],
    style: 'ballad',
  },
  entertainer: {
    beatsPerChord: 2,
    progression: [CHORD_C, CHORD_C, CHORD_F, CHORD_C, CHORD_C, CHORD_G7, CHORD_C, CHORD_G7],
    style: 'march',
  },
  master_bach_prelude_c: {
    beatsPerChord: 4,
    progression: [CHORD_C, CHORD_Dm, CHORD_G7, CHORD_C, CHORD_Am, CHORD_D7, CHORD_G, CHORD_C],
    style: 'warm',
  },
  master_fur_elise_2h: {
    beatsPerChord: 3,
    progression: [CHORD_Am, CHORD_E7, CHORD_Am, CHORD_C, CHORD_G, CHORD_Am, CHORD_E7, CHORD_Am],
    style: 'waltz',
  },
  master_moonlight_2h: {
    beatsPerChord: 3,
    progression: [CHORD_Csm, CHORD_Csm, CHORD_A, CHORD_D, CHORD_Gs7, CHORD_Csm, CHORD_Gs7, CHORD_Csm],
    style: 'ballad',
  },
  master_nocturne_2h: {
    beatsPerChord: 3,
    progression: [CHORD_Eb, CHORD_Eb, CHORD_Bb7, CHORD_Eb, CHORD_Ab, CHORD_Eb, CHORD_Bb7, CHORD_Eb],
    style: 'waltz',
  },
};

function playSoftVoice(
  ctx: AudioContext,
  midi: number,
  durSec: number,
  volume: number,
  type: OscillatorType = 'triangle'
): void {
  const now = ctx.currentTime;
  const freq = 440 * Math.pow(2, (midi - 69) / 12);
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.12, durSec));

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + Math.max(0.14, durSec) + 0.03);
}

/**
 * Plays one musical beat of gentle, tasteful background accompaniment
 * locked to the song's chord progression and live tempo.
 */
export function playAccompanimentBeat(
  songId: string,
  beatIndex: number,
  beatSec: number
): void {
  const ctx = getSharedAudioContext();
  if (!ctx) return;

  const spec = SONG_ACCOMP[songId] || SONG_ACCOMP.twinkle;
  const chordIdx = Math.floor(beatIndex / spec.beatsPerChord) % spec.progression.length;
  const posInChord = beatIndex % spec.beatsPerChord;
  const current = spec.progression[chordIdx];

  if (spec.style === 'waltz') {
    if (posInChord === 0) {
      playSoftVoice(ctx, current.bass, beatSec * 1.4, 0.13, 'triangle');
    } else {
      for (const n of current.chord) {
        playSoftVoice(ctx, n, beatSec * 0.75, 0.045, 'sine');
      }
    }
  } else if (spec.style === 'march') {
    if (posInChord === 0) {
      playSoftVoice(ctx, current.bass, beatSec * 0.9, 0.13, 'triangle');
      for (const n of current.chord) {
        playSoftVoice(ctx, n, beatSec * 0.6, 0.038, 'sine');
      }
    } else {
      for (const n of current.chord) {
        playSoftVoice(ctx, n, beatSec * 0.55, 0.045, 'triangle');
      }
    }
  } else if (spec.style === 'ballad') {
    if (posInChord === 0) {
      playSoftVoice(ctx, current.bass, beatSec * 1.9, 0.13, 'triangle');
      for (const n of current.chord) {
        playSoftVoice(ctx, n, beatSec * 1.8, 0.042, 'sine');
      }
    } else {
      // Gentle arpeggio pulse on off-beat
      const arpNote = current.chord[posInChord % current.chord.length];
      playSoftVoice(ctx, arpNote, beatSec * 0.95, 0.045, 'sine');
    }
  } else {
    // 'warm'
    if (posInChord === 0) {
      playSoftVoice(ctx, current.bass, beatSec * 1.6, 0.12, 'triangle');
      for (const n of current.chord) {
        playSoftVoice(ctx, n, beatSec * 1.5, 0.042, 'sine');
      }
    } else {
      playSoftVoice(ctx, current.chord[1], beatSec * 0.85, 0.036, 'sine');
    }
  }
}
