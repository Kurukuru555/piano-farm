import { MetronomeSessionResult, RhythmHit, RhythmJudgment } from '../types/game';

/**
 * High-precision Web Audio API lookahead metronome engine.
 * Tracks exact wall-clock beat grid timestamps via performance.now() for millisecond rhythm evaluation.
 */
export class MetronomeEngine {
  private ctx: AudioContext | null = null;
  private schedulerId: number | null = null;
  private isRunning = false;
  private bpm = 90;
  private beatsPerMeasure = 4;
  private currentBeatIndex = 0;
  private nextNoteAudioTime = 0;
  private gridOriginPerfMs = 0;
  private onBeatCallback: ((beatInMeasure: number) => void) | null = null;
  private visualTimers: number[] = [];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setParams(bpm: number, beatsPerMeasure: number): void {
    const clampedBpm = Math.max(40, Math.min(208, Math.round(bpm)));
    const changed = clampedBpm !== this.bpm || beatsPerMeasure !== this.beatsPerMeasure;
    this.bpm = clampedBpm;
    this.beatsPerMeasure = beatsPerMeasure;

    // Re-anchor grid smoothly if BPM changes while running
    if (changed && this.isRunning && this.ctx) {
      const nowPerf = performance.now();
      this.gridOriginPerfMs = nowPerf;
    }
  }

  public getGridOriginPerfMs(): number {
    return this.gridOriginPerfMs;
  }

  public getBeatIntervalMs(): number {
    return 60000 / this.bpm;
  }

  private scheduleClick(beatInMeasure: number, audioTime: number, delayMs: number): void {
    if (!this.ctx) return;
    const isAccent = beatInMeasure === 0;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isAccent ? 1280 : 880, audioTime);

    gain.gain.setValueAtTime(0.001, audioTime);
    gain.gain.linearRampToValueAtTime(isAccent ? 0.36 : 0.22, audioTime + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0008, audioTime + 0.055);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(audioTime);
    osc.stop(audioTime + 0.065);

    // Sync visual beat indicator
    const tid = window.setTimeout(() => {
      if (this.isRunning) {
        this.onBeatCallback?.(beatInMeasure);
      }
    }, Math.max(0, delayMs));
    this.visualTimers.push(tid);
    if (this.visualTimers.length > 32) {
      this.visualTimers.shift();
    }
  }

  public start(
    bpm: number,
    beatsPerMeasure: number,
    onBeat: (beatInMeasure: number) => void
  ): void {
    this.stop();
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.bpm = Math.max(40, Math.min(208, Math.round(bpm)));
    this.beatsPerMeasure = beatsPerMeasure;
    this.onBeatCallback = onBeat;
    this.isRunning = true;
    this.currentBeatIndex = 0;

    const leadInSec = 0.06;
    this.nextNoteAudioTime = ctx.currentTime + leadInSec;
    this.gridOriginPerfMs = performance.now() + leadInSec * 1000;

    const scheduleAheadSec = 0.12;
    const tick = () => {
      if (!this.isRunning || !this.ctx) return;
      while (this.nextNoteAudioTime < this.ctx.currentTime + scheduleAheadSec) {
        const beatInMeasure = this.currentBeatIndex % this.beatsPerMeasure;
        const delayMs = (this.nextNoteAudioTime - this.ctx.currentTime) * 1000;
        this.scheduleClick(beatInMeasure, this.nextNoteAudioTime, delayMs);

        // Keep grid origin synced tightly to audio clock
        if (this.currentBeatIndex === 0) {
          this.gridOriginPerfMs = performance.now() + delayMs;
        }

        const secondsPerBeat = 60.0 / this.bpm;
        this.nextNoteAudioTime += secondsPerBeat;
        this.currentBeatIndex++;
      }
    };

    tick();
    this.schedulerId = window.setInterval(tick, 25);
  }

  public stop(): void {
    this.isRunning = false;
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    for (const tid of this.visualTimers) {
      window.clearTimeout(tid);
    }
    this.visualTimers = [];
  }
}

/**
 * Evaluates how close a keystroke is to the nearest rhythmic subdivision grid point.
 * deltaMs < 0 => early (rushing), deltaMs > 0 => late (dragging).
 */
export function evaluateRhythmHit(
  hitPerfMs: number,
  gridOriginPerfMs: number,
  bpm: number,
  subdivision: number
): RhythmHit {
  const stepMs = 60000 / bpm / Math.max(1, subdivision);
  const elapsed = hitPerfMs - gridOriginPerfMs;
  const nearestStep = Math.round(elapsed / stepMs);
  const expectedMs = nearestStep * stepMs;
  const deltaMs = Math.round(elapsed - expectedMs);
  const absDelta = Math.abs(deltaMs);

  // Scale thresholds gently with tempo, capped for fair feel
  const perfectWindow = Math.min(32, Math.max(22, stepMs * 0.12));
  const goodWindow = Math.min(68, Math.max(46, stepMs * 0.24));

  let judgment: RhythmJudgment;
  if (absDelta <= perfectWindow) {
    judgment = 'perfect';
  } else if (absDelta <= goodWindow) {
    judgment = 'good';
  } else if (deltaMs < 0) {
    judgment = 'early';
  } else {
    judgment = 'late';
  }

  return {
    deltaMs,
    judgment,
    timestamp: Date.now(),
  };
}

/**
 * Computes the post-session rhythm evaluation report (0-100 score, grade S/A/B/C, tendency analysis).
 */
export function buildMetronomeSessionResult(
  hits: RhythmHit[],
  bpm: number,
  beatsPerMeasure: number,
  subdivision: number,
  maxCombo: number
): MetronomeSessionResult | null {
  if (hits.length < 4) return null;

  let perfectCount = 0;
  let goodCount = 0;
  let earlyCount = 0;
  let lateCount = 0;
  let sumDelta = 0;
  let sumAbs = 0;

  for (const h of hits) {
    sumDelta += h.deltaMs;
    sumAbs += Math.abs(h.deltaMs);
    if (h.judgment === 'perfect') perfectCount++;
    else if (h.judgment === 'good') goodCount++;
    else if (h.judgment === 'early') earlyCount++;
    else lateCount++;
  }

  const totalHits = hits.length;
  const avgDeltaMs = Math.round(sumDelta / totalHits);
  const avgAbsErrorMs = Math.round(sumAbs / totalHits);

  // Weighted accuracy score + stability bonus
  const accuracyPart =
    ((perfectCount * 1.0 + goodCount * 0.72) / totalHits) * 80;
  const precisionPart = Math.max(0, 20 - (avgAbsErrorMs / 80) * 20);
  const score = Math.max(0, Math.min(100, Math.round(accuracyPart + precisionPart)));

  let grade: 'S' | 'A' | 'B' | 'C' = 'C';
  if (score >= 90) grade = 'S';
  else if (score >= 75) grade = 'A';
  else if (score >= 55) grade = 'B';

  let tendencyLabel = 'テンポがとても安定しています！';
  if (avgDeltaMs <= -14) {
    tendencyLabel = `少し走り気味（平均 ${avgDeltaMs}ms）`;
  } else if (avgDeltaMs >= 14) {
    tendencyLabel = `少しもたり気味（平均 +${avgDeltaMs}ms）`;
  } else if (avgAbsErrorMs > 42) {
    tendencyLabel = '拍のブレがやや大きめ（ゆっくり練習がおすすめ）';
  }

  return {
    id: `rhythm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    recordedAt: Date.now(),
    bpm,
    beatsPerMeasure,
    subdivision,
    totalHits,
    perfectCount,
    goodCount,
    earlyCount,
    lateCount,
    maxCombo,
    avgDeltaMs,
    avgAbsErrorMs,
    score,
    grade,
    tendencyLabel,
    recentDeltas: hits.slice(-32).map((h) => h.deltaMs),
  };
}
