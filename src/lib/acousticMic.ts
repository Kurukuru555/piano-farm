export interface AcousticStrike {
  note: number;
  velocity: number;
  timestamp: number;
}

export interface AcousticMicCallbacks {
  onStrike: (strike: AcousticStrike) => void;
  onLevel?: (level: number) => void; // 0..1 visual meter level
}

const BASS_NOTES = [48, 50, 52, 53, 55, 57]; // C3..A3 (< middle C)
const TREBLE_NOTES = [62, 64, 65, 67, 69, 71, 72, 74]; // D4..D5 (>= middle C)

export function hasMicrophoneSupport(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices !== 'undefined' &&
    typeof navigator.mediaDevices.getUserMedia === 'function'
  );
}

export function formatMicError(err: unknown): string {
  const e = err as { name?: string; message?: string } | undefined;
  const name = e?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'マイクの使用が許可されませんでした。ブラウザの設定からマイクを許可してください。';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'マイクが見つかりませんでした。端末のマイク接続を確認してください。';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return '他のアプリがマイクを使用中のため開始できませんでした。';
  }
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return 'マイク入力には HTTPS 環境が必要です。';
  }
  return `マイク入力を開始できませんでした（${e?.message || '不明なエラー'}）`;
}

/**
 * Local-only Web Audio API acoustic piano onset detector.
 * Designed specifically for growing crops and Pinomaru EXP from an acoustic piano
 * without requiring Bluetooth MIDI or any cloud service.
 */
export class AcousticPianoMic {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private rafId: number | null = null;
  private running = false;

  private sensitivity = 0.55; // 0.1 (low) .. 1.0 (high)
  private prevRms = 0;
  private lastStrikeMs = 0;
  private lastLevelEmitMs = 0;
  private bassCursor = 0;
  private trebleCursor = 0;

  private timeBuf: Float32Array<ArrayBuffer> | null = null;
  private freqBuf: Uint8Array<ArrayBuffer> | null = null;

  setSensitivity(value: number): void {
    this.sensitivity = Math.max(0.1, Math.min(1.0, value));
  }

  getSensitivity(): number {
    return this.sensitivity;
  }

  async start(callbacks: AcousticMicCallbacks): Promise<void> {
    this.stop();

    if (!hasMicrophoneSupport()) {
      throw new Error('このブラウザはマイク入力（getUserMedia）に対応していません。');
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        video: false,
      });
    } catch {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const source = ctx.createMediaStreamSource(stream);

    // Band-limit to acoustic piano fundamentals & primary harmonics (80Hz - 4200Hz)
    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 80;
    highpass.Q.value = 0.7;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 4200;
    lowpass.Q.value = 0.7;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.2;

    source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(analyser);

    this.ctx = ctx;
    this.stream = stream;
    this.analyser = analyser;
    this.timeBuf = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
    this.freqBuf = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    this.prevRms = 0;
    this.lastStrikeMs = 0;
    this.lastLevelEmitMs = 0;
    this.running = true;

    const sampleRate = ctx.sampleRate;
    const binHz = sampleRate / analyser.fftSize;
    const bassStartBin = Math.max(1, Math.floor(80 / binHz));
    const bassEndBin = Math.max(bassStartBin + 1, Math.floor(320 / binHz));
    const trebleEndBin = Math.min(
      analyser.frequencyBinCount - 1,
      Math.ceil(3200 / binHz)
    );

    const tick = () => {
      if (!this.running || !this.analyser || !this.timeBuf || !this.freqBuf) return;

      this.analyser.getFloatTimeDomainData(this.timeBuf);
      let sumSq = 0;
      for (let i = 0; i < this.timeBuf.length; i++) {
        const s = this.timeBuf[i];
        sumSq += s * s;
      }
      const rms = Math.sqrt(sumSq / this.timeBuf.length);

      const now = performance.now();

      // Emit smoothed visual meter level (~15fps)
      if (callbacks.onLevel && now - this.lastLevelEmitMs >= 65) {
        this.lastLevelEmitMs = now;
        const visualLevel = Math.min(1, rms * 6.5);
        callbacks.onLevel(visualLevel);
      }

      // Dynamic thresholds driven by user sensitivity slider (0.1..1.0)
      const invSens = 1 - this.sensitivity;
      const rmsThreshold = 0.008 + invSens * 0.055;
      const attackThreshold = 0.005 + invSens * 0.025;
      const deltaRms = rms - this.prevRms;

      // Refractory window (110ms) avoids double-triggering on piano hammer decay
      if (
        now - this.lastStrikeMs >= 110 &&
        rms >= rmsThreshold &&
        deltaRms >= attackThreshold
      ) {
        this.lastStrikeMs = now;

        // Estimate bass vs treble register for hand-balance realism
        this.analyser.getByteFrequencyData(this.freqBuf);
        let bassSum = 0;
        let trebleSum = 0;
        for (let b = bassStartBin; b <= bassEndBin; b++) {
          bassSum += this.freqBuf[b];
        }
        for (let b = bassEndBin + 1; b <= trebleEndBin; b++) {
          trebleSum += this.freqBuf[b];
        }
        const bassAvg = bassSum / Math.max(1, bassEndBin - bassStartBin + 1);
        const trebleAvg = trebleSum / Math.max(1, trebleEndBin - bassEndBin);
        const isBass = bassAvg > trebleAvg * 1.15;

        let note: number;
        if (isBass) {
          note = BASS_NOTES[this.bassCursor % BASS_NOTES.length];
          this.bassCursor++;
        } else {
          note = TREBLE_NOTES[this.trebleCursor % TREBLE_NOTES.length];
          this.trebleCursor++;
        }

        // Map loudness above threshold to natural piano MIDI velocity (38..120)
        const normLoudness = Math.min(1, Math.max(0, (rms - rmsThreshold) / 0.16));
        const velocity = Math.round(38 + normLoudness * 82);

        callbacks.onStrike({
          note,
          velocity,
          timestamp: Date.now(),
        });
      }

      // Exponential smoothing of reference envelope so sustained decay stays below attack threshold
      this.prevRms = rms > this.prevRms ? rms * 0.65 + this.prevRms * 0.35 : rms * 0.25 + this.prevRms * 0.75;

      this.rafId = window.requestAnimationFrame(tick);
    };

    this.rafId = window.requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
      this.stream = null;
    }
    if (this.ctx) {
      try {
        void this.ctx.close();
      } catch {
        // ignore
      }
      this.ctx = null;
    }
    this.analyser = null;
    this.timeBuf = null;
    this.freqBuf = null;
    this.prevRms = 0;
  }
}
