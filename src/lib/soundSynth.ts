import { getReadyGrandPiano, getSharedAudioContext } from './grandPiano';

export function playPreviewTone(midiNote: number, velocity: number, damperOn = false): void {
  const realPiano = getReadyGrandPiano();
  if (realPiano) {
    realPiano.start({
      note: midiNote,
      velocity: Math.max(18, Math.min(127, velocity)),
      duration: damperOn ? 1.4 : 0.55,
    });
    return;
  }

  const ctx = getSharedAudioContext();
  if (!ctx) return;

  const freq = 440 * Math.pow(2, (midiNote - 69) / 12);
  const gainPeak = Math.max(0.02, Math.min(0.22, (velocity / 127) * 0.22));
  const duration = damperOn ? 1.1 : 0.45;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);

  harmonic.type = 'sine';
  harmonic.frequency.setValueAtTime(freq * 2, now);

  const harmonicGain = ctx.createGain();
  harmonicGain.gain.setValueAtTime(0.18, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

  osc.connect(gain);
  harmonic.connect(harmonicGain);
  harmonicGain.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  harmonic.start(now);
  osc.stop(now + duration + 0.05);
  harmonic.stop(now + duration + 0.05);
}
