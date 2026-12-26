import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CROP_MAP,
  getPremiumTierInfo,
  MAX_PLOTS,
  MAX_PREMIUM_POINTS,
  PLOT_EXPANSION_PRICES,
  QUALITY_MAP,
  SHOP_ITEMS,
} from '../data/catalog';
import { DESTINATION_MAP, getWorldBonuses } from '../data/worldMap';
import { AcousticPianoMic, formatMicError } from '../lib/acousticMic';
import {
  BleMidiConnection,
  connectBleMidi,
  connectWebMidi,
  connectWsBridge,
  ConnectionProgress,
  formatBleError,
} from '../lib/bleMidi';
import {
  evaluateExpressiveness,
  isRepeatedNoteSpam,
  WINDOW_SIZE,
} from '../lib/expressiveness';
import {
  ALL_HOUSE_ITEMS,
  FOOD_MAP,
  FOODS,
  HOUSE_ITEM_MAP,
  OUTFIT_MAP,
  OUTFITS,
  rollGachaPool,
} from '../data/houseCatalog';
import { RARITY_STYLE, rollSpiritFromEgg, SPIRIT_MAP, SpiritSpecies } from '../data/spiritsCatalog';
import {
  computeUpdatedStreak,
  createFreshEgg,
  createInitialState,
  downgradeQualityRank,
  EGG_SLOT_PRICES,
  getBetterQualityRank,
  getDailyBoomingCrops,
  getFarmHealthStatus,
  getLocalDateKey,
  getSellPrice,
  loadGameState,
  ROOM_UPGRADE_TIERS,
  saveGameState,
  STARTER_OUTFIT_IDS,
  STORAGE_KEY,
} from '../lib/gameEngine';
import { getTimePowerInfo } from '../lib/timeCurve';
import {
  getExpMultiplierForQuality,
  getMascotProgress,
} from '../lib/mascot';
import { playSfx } from '../lib/sfx';
import { MidiPlaybackEngine, PlaybackToneId } from '../lib/midiRecorder';
import { PINOMARU_SONGS } from '../data/pinomaruSongs';
import { PinomaruSongPlayer } from '../lib/pinomaruPlayer';
import {
  buildMetronomeSessionResult,
  evaluateRhythmHit,
  MetronomeEngine,
} from '../lib/metronome';
import {
  CropId,
  DestinationId,
  ExpressivenessBreakdown,
  FloatingParticle,
  GameState,
  MetronomeSessionResult,
  MidiEvent,
  NoteRecord,
  OutputTarget,
  PedalRecord,
  PracticeRecording,
  RecordedMidiEvent,
  RhythmHit,
} from '../types/game';

const NOTE_SYMBOLS = ['♪', '♫', '♩', '♬'];
const NOTE_COLORS = ['#10b981', '#f59e0b', '#ec4899', '#3b82f6', '#8b5cf6'];

export function usePianoFarm() {
  const [state, setState] = useState<GameState>(() => loadGameState());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Debug time override: minutes of day (360..1380) or null for real clock
  const [debugMinutes, setDebugMinutes] = useState<number | null>(null);

  // BLE-MIDI state
  const [bleConnected, setBleConnected] = useState(false);
  const [bleConnecting, setBleConnecting] = useState(false);
  const [bleDeviceName, setBleDeviceName] = useState<string | null>(null);
  const [bleError, setBleError] = useState<string | null>(null);
  const [bleProgress, setBleProgress] = useState<ConnectionProgress>({
    step: 'idle',
    message: 'ピアノと接続する準備ができています',
  });
  const [midiPacketCount, setMidiPacketCount] = useState(0);
  const bleConnectionRef = useRef<BleMidiConnection | null>(null);

  // Acoustic Piano Microphone state (farm growth & Pinomaru EXP only)
  const [micConnected, setMicConnected] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micSensitivity, setMicSensitivity] = useState(0.55);
  const [micError, setMicError] = useState<string | null>(null);
  const acousticMicRef = useRef<AcousticPianoMic | null>(null);

  // Real-time practice duration tracker (accumulates inter-keystroke intervals <= 10s)
  const lastKeystrokePerfMsRef = useRef<number | null>(null);
  // Fractional coin accumulator so 5,000 keystrokes/20min yields ~1,000..1,800G cleanly
  const coinRemainderRef = useRef<number>(0);

  // Real-time MIDI analysis refs & derived state
  const noteWindowRef = useRef<NoteRecord[]>([]);
  const pedalEventsRef = useRef<PedalRecord[]>([]);
  const activeNotesRef = useRef<Map<number, NoteRecord>>(new Map());
  const liveNoteListenersRef = useRef<Set<(note: number, velocity: number) => void>>(new Set());

  const subscribeNoteOn = useCallback((listener: (note: number, velocity: number) => void) => {
    liveNoteListenersRef.current.add(listener);
    return () => {
      liveNoteListenersRef.current.delete(listener);
    };
  }, []);
  const [damperPressed, setDamperPressed] = useState(false);
  const [isSpamming, setIsSpamming] = useState(false);
  const [lastNoteInfo, setLastNoteInfo] = useState<{ note: number; velocity: number } | null>(
    null
  );
  const [expressiveness, setExpressiveness] = useState<ExpressivenessBreakdown>(() =>
    evaluateExpressiveness([], [])
  );

  // Visual feedback
  const [particles, setParticles] = useState<FloatingParticle[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [mascotReacting, setMascotReacting] = useState(false);
  const mascotBounceTimerRef = useRef<number | null>(null);

  // Recording & Playback state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingElapsedMs, setRecordingElapsedMs] = useState(0);
  const [recordingNoteCount, setRecordingNoteCount] = useState(0);
  const isRecordingRef = useRef(false);
  const recordingStartPerfRef = useRef(0);
  const recordingBleLastTsRef = useRef<number | null>(null);
  const recordingBleClockOffsetMsRef = useRef(0);
  const recordingLastArrivalPerfRef = useRef(0);
  const recordingEventsRef = useRef<RecordedMidiEvent[]>([]);
  const recordingNotesRef = useRef(0);

  const playbackEngineRef = useRef<MidiPlaybackEngine | null>(null);
  const [playingRecordingId, setPlayingRecordingId] = useState<string | null>(null);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [playbackTone, setPlaybackToneState] = useState<PlaybackToneId>('piano');
  const [recordingOutputTarget, setRecordingOutputTarget] = useState<OutputTarget>('piano');

  const setPlaybackTone = useCallback((tone: PlaybackToneId) => {
    setPlaybackToneState(tone);
    playbackEngineRef.current?.setTone(tone);
  }, []);

  if (!playbackEngineRef.current) {
    playbackEngineRef.current = new MidiPlaybackEngine();
  }

  // Pinomaru Original Piano Recital Player
  const pinomaruPlayerRef = useRef<PinomaruSongPlayer | null>(null);
  if (!pinomaruPlayerRef.current) {
    pinomaruPlayerRef.current = new PinomaruSongPlayer();
  }
  const [playingPinomaruStage, setPlayingPinomaruStage] = useState<number | null>(null);
  const [pinomaruSongLoading, setPinomaruSongLoading] = useState(false);
  const [pinomaruSongProgress, setPinomaruSongProgress] = useState(0);

  // Metronome & Rhythm Evaluation state
  const metronomeEngineRef = useRef<MetronomeEngine | null>(null);
  if (!metronomeEngineRef.current) {
    metronomeEngineRef.current = new MetronomeEngine();
  }
  const [metronomeRunning, setMetronomeRunning] = useState(false);
  const [metronomeBpm, setMetronomeBpm] = useState(90);
  const [metronomeBeats, setMetronomeBeats] = useState(4);
  const [metronomeSubdivision, setMetronomeSubdivision] = useState(2); // 1=quarter, 2=eighth, 4=sixteenth
  const [metronomeCurrentBeat, setMetronomeCurrentBeat] = useState(-1);
  const [lastRhythmHit, setLastRhythmHit] = useState<RhythmHit | null>(null);
  const [rhythmCombo, setRhythmCombo] = useState(0);
  const [liveRhythmCount, setLiveRhythmCount] = useState(0);
  const [lastMetronomeResult, setLastMetronomeResult] = useState<MetronomeSessionResult | null>(
    null
  );

  const metronomeRunningRef = useRef(false);
  const metronomeBpmRef = useRef(90);
  const metronomeBeatsRef = useRef(4);
  const metronomeSubdivisionRef = useRef(2);
  const rhythmHitsRef = useRef<RhythmHit[]>([]);
  const rhythmComboRef = useRef(0);
  const rhythmMaxComboRef = useRef(0);
  const lastRhythmOnsetPerfRef = useRef(0);

  metronomeBpmRef.current = metronomeBpm;
  metronomeBeatsRef.current = metronomeBeats;
  metronomeSubdivisionRef.current = metronomeSubdivision;

  useEffect(() => {
    if (!isRecording) return;
    const id = window.setInterval(() => {
      setRecordingElapsedMs(Math.round(performance.now() - recordingStartPerfRef.current));
    }, 250);
    return () => window.clearInterval(id);
  }, [isRecording]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  // Persist state to localStorage
  useEffect(() => {
    saveGameState(state);
  }, [state]);

  // Real-time clock tick every 5 seconds
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 5000);
    return () => window.clearInterval(id);
  }, []);

  // Effective Date considering debug time slider
  const effectiveDate = useMemo(() => {
    const d = new Date(nowMs);
    if (debugMinutes !== null) {
      const h = Math.floor(debugMinutes / 60) % 24;
      const m = debugMinutes % 60;
      d.setHours(h, m, 0, 0);
    }
    return d;
  }, [nowMs, debugMinutes]);

  const timePower = useMemo(() => getTimePowerInfo(effectiveDate), [effectiveDate]);
  const todayKey = useMemo(() => getLocalDateKey(effectiveDate), [effectiveDate]);
  const boomingCrops = useMemo(() => getDailyBoomingCrops(todayKey), [todayKey]);

  const farmHealth = useMemo(
    () => getFarmHealthStatus(state.lastPracticedAt, state.protectionUntil, nowMs),
    [state.lastPracticedAt, state.protectionUntil, nowMs]
  );

  const mascotProgress = useMemo(
    () => getMascotProgress(state.mascotExp),
    [state.mascotExp]
  );

  const worldBonuses = useMemo(
    () => getWorldBonuses(state.unlockedDestinations),
    [state.unlockedDestinations]
  );
  const worldBonusesRef = useRef(worldBonuses);
  worldBonusesRef.current = worldBonuses;

  // Apply wilt quality penalty automatically when farm enters wilted state
  useEffect(() => {
    if (farmHealth.status === 'wilted') {
      setState((prev) => {
        const needsUpdate = prev.plots.some((p) => p.cropId && !p.witherPenalty);
        if (!needsUpdate) return prev;
        return {
          ...prev,
          plots: prev.plots.map((p) =>
            p.cropId ? { ...p, witherPenalty: true } : p
          ),
        };
      });
    }
  }, [farmHealth.status]);

  // Spawn note & droplet particles
  const spawnParticles = useCallback((count = 1, sleeping = false) => {
    const created: FloatingParticle[] = [];
    for (let i = 0; i < count; i++) {
      const baseId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      if (sleeping) {
        created.push({
          id: `${baseId}-z`,
          kind: 'zzz',
          x: 20 + Math.random() * 60,
          label: 'Zzz',
        });
      } else {
        created.push({
          id: `${baseId}-n`,
          kind: 'note',
          x: 14 + Math.random() * 72,
          label: NOTE_SYMBOLS[Math.floor(Math.random() * NOTE_SYMBOLS.length)],
          color: NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)],
        });
        created.push({
          id: `${baseId}-d`,
          kind: 'droplet',
          x: 14 + Math.random() * 72,
        });
      }
    }
    setParticles((prev) => [...prev.slice(-24), ...created]);
    window.setTimeout(() => {
      const ids = new Set(created.map((p) => p.id));
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 1150);
  }, []);

  // Refs to keep latest timePower/date inside BLE callback without re-subscribing
  const timePowerRef = useRef(timePower);
  timePowerRef.current = timePower;
  const effectiveDateRef = useRef(effectiveDate);
  effectiveDateRef.current = effectiveDate;

  // Core MIDI event processor (used by BLE-MIDI, Acoustic Mic, and Debug tools)
  const processMidiEvents = useCallback(
    (events: MidiEvent[], options?: { suppressParticles?: boolean; farmOnly?: boolean }) => {
      if (events.length === 0) return;

      const farmOnly = Boolean(options?.farmOnly);
      let noteOnCount = 0;
      let batchHighNotes = 0;
      let batchLowNotes = 0;
      let batchChordNotes = 0;
      let latestNote: { note: number; velocity: number } | null = null;
      let totalGrowthFactor = 0;
      let spamDetected = false;

      const batchPerfNow = performance.now();

      for (const ev of events) {
        if (!farmOnly && isRecordingRef.current) {
          let offsetMs: number;
          const wallOffsetMs = Math.max(0, batchPerfNow - recordingStartPerfRef.current);

          // Use PX-S1100 13-bit BLE-MIDI hardware timestamp when available to remove Bluetooth jitter
          if (ev.bleTimestamp > 0) {
            if (
              recordingBleLastTsRef.current === null ||
              batchPerfNow - recordingLastArrivalPerfRef.current > 2500
            ) {
              // Anchor BLE clock on first event or after a long pause (>2.5s)
              recordingBleLastTsRef.current = ev.bleTimestamp;
              recordingBleClockOffsetMsRef.current = wallOffsetMs;
              offsetMs = wallOffsetMs;
            } else {
              // 13-bit timestamp wraps every 8192ms
              let deltaBle = ev.bleTimestamp - recordingBleLastTsRef.current;
              if (deltaBle < -4096) deltaBle += 8192;
              if (deltaBle > 4096) deltaBle -= 8192;
              deltaBle = Math.max(0, deltaBle);

              const nextBleOffset = recordingBleClockOffsetMsRef.current + deltaBle;
              // Gently re-sync if hardware clock drifts >120ms from wall clock
              offsetMs =
                Math.abs(nextBleOffset - wallOffsetMs) > 120
                  ? wallOffsetMs
                  : nextBleOffset;

              recordingBleLastTsRef.current = ev.bleTimestamp;
              recordingBleClockOffsetMsRef.current = offsetMs;
            }
            recordingLastArrivalPerfRef.current = batchPerfNow;
          } else {
            offsetMs = wallOffsetMs;
          }

          if (ev.type === 'noteOn') {
            recordingEventsRef.current.push({
              offsetMs: Math.round(offsetMs),
              type: 'noteOn',
              note: ev.note,
              velocity: ev.velocity,
            });
            recordingNotesRef.current += 1;
          } else if (ev.type === 'noteOff') {
            recordingEventsRef.current.push({
              offsetMs: Math.round(offsetMs),
              type: 'noteOff',
              note: ev.note,
            });
          } else if (ev.type === 'damper') {
            recordingEventsRef.current.push({
              offsetMs: Math.round(offsetMs),
              type: 'damper',
              value: ev.value,
              pressed: ev.pressed,
            });
          }
        }

        if (ev.type === 'damper') {
          setDamperPressed(ev.pressed);
          pedalEventsRef.current.push({
            value: ev.value,
            pressed: ev.pressed,
            timestamp: ev.timestamp,
          });
          if (pedalEventsRef.current.length > 200) {
            pedalEventsRef.current = pedalEventsRef.current.slice(-200);
          }
        } else if (ev.type === 'noteOff') {
          const active = activeNotesRef.current.get(ev.note);
          if (active) {
            active.releasedAt = ev.timestamp;
            activeNotesRef.current.delete(ev.note);
          }
        } else if (ev.type === 'noteOn') {
          if (!farmOnly) {
            for (const listener of liveNoteListenersRef.current) {
              try {
                listener(ev.note, ev.velocity);
              } catch {
                // ignore
              }
            }
          }

          if (!farmOnly && metronomeRunningRef.current && metronomeEngineRef.current) {
            const hitPerf = performance.now();
            // Deduplicate simultaneous chord notes within 35ms as one rhythmic onset
            if (hitPerf - lastRhythmOnsetPerfRef.current > 35) {
              lastRhythmOnsetPerfRef.current = hitPerf;
              const hit = evaluateRhythmHit(
                hitPerf,
                metronomeEngineRef.current.getGridOriginPerfMs(),
                metronomeBpmRef.current,
                metronomeSubdivisionRef.current
              );
              rhythmHitsRef.current.push(hit);
              if (hit.judgment === 'perfect' || hit.judgment === 'good') {
                rhythmComboRef.current += 1;
                if (rhythmComboRef.current > rhythmMaxComboRef.current) {
                  rhythmMaxComboRef.current = rhythmComboRef.current;
                }
              } else {
                rhythmComboRef.current = 0;
              }
              setLastRhythmHit(hit);
              setRhythmCombo(rhythmComboRef.current);
              setLiveRhythmCount(rhythmHitsRef.current.length);
            }
          }

          const hadOverlap = activeNotesRef.current.size > 0;
          const record: NoteRecord = {
            note: ev.note,
            velocity: ev.velocity,
            timestamp: ev.timestamp,
            hadOverlap,
          };
          activeNotesRef.current.set(ev.note, record);
          noteWindowRef.current.push(record);
          if (noteWindowRef.current.length > WINDOW_SIZE) {
            noteWindowRef.current = noteWindowRef.current.slice(-WINDOW_SIZE);
          }

          const isSpam = isRepeatedNoteSpam(noteWindowRef.current);
          if (isSpam) spamDetected = true;
          const antiCheatMult = isSpam ? 0.1 : 1.0;

          totalGrowthFactor += timePowerRef.current.multiplier * antiCheatMult;
          noteOnCount++;
          if (ev.note >= 60) batchHighNotes++;
          else batchLowNotes++;
          if (hadOverlap) batchChordNotes++;
          latestNote = { note: ev.note, velocity: ev.velocity };
        }
      }

      const breakdown = evaluateExpressiveness(
        noteWindowRef.current,
        pedalEventsRef.current
      );
      setExpressiveness(breakdown);

      if (isRecordingRef.current) {
        setRecordingNoteCount(recordingNotesRef.current);
      }

      if (noteOnCount === 0) return;

      // Accumulate estimated practice duration: count active inter-keystroke intervals (<= 10s)
      let addedPracticeSec = 0;
      const prevKeyPerf = lastKeystrokePerfMsRef.current;
      if (prevKeyPerf !== null) {
        const gapSec = (batchPerfNow - prevKeyPerf) / 1000;
        if (gapSec > 0 && gapSec <= 10) {
          addedPracticeSec = gapSec;
        } else if (gapSec > 10) {
          addedPracticeSec = 1;
        }
      } else {
        addedPracticeSec = 1;
      }
      lastKeystrokePerfMsRef.current = batchPerfNow;

      setIsSpamming(spamDetected);
      if (latestNote) setLastNoteInfo(latestNote);

      if (!options?.suppressParticles) {
        spawnParticles(Math.min(3, noteOnCount), timePowerRef.current.isSleepTime);
      }

      // Trigger cute mascot bounce on play
      setMascotReacting(true);
      if (mascotBounceTimerRef.current) {
        window.clearTimeout(mascotBounceTimerRef.current);
      }
      mascotBounceTimerRef.current = window.setTimeout(() => {
        setMascotReacting(false);
      }, 220);

      const currentNow = Date.now();
      const dateObj = effectiveDateRef.current;
      const dateKey = getLocalDateKey(dateObj);

      let recoveredNow = false;
      let dailyBonusGranted = false;
      let levelUpMsg: string | null = null;
      let premiumUpgradeMsg: string | null = null;
      let ticketRewardMsg: string | null = null;

      const qualityExpMult = getExpMultiplierForQuality(breakdown.rank);
      const baseNoteExp = Math.max(
        1,
        Math.round(
          noteOnCount *
            qualityExpMult *
            worldBonusesRef.current.expMult *
            (spamDetected ? 0.1 : 1.0)
        )
      );

      setState((prev) => {
        const health = getFarmHealthStatus(
          prev.lastPracticedAt,
          prev.protectionUntil,
          currentNow
        );

        let nextLastPracticedAt = prev.lastPracticedAt;
        let nextRecovery = prev.recoveryKeystrokes;
        let canGrow = true;

        if (health.status === 'withered') {
          canGrow = false;
        } else if (health.status === 'dry' || health.status === 'wilted') {
          if (health.status === 'wilted') {
            canGrow = false; // Growth stopped while wilted until recovered
          }
          nextRecovery = prev.recoveryKeystrokes + noteOnCount;
          if (nextRecovery >= 100) {
            nextRecovery = 0;
            nextLastPracticedAt = currentNow;
            recoveredNow = true;
          }
        } else {
          // healthy
          nextLastPracticedAt = currentNow;
          nextRecovery = 0;
        }

        let totalPointsApplied = 0;
        const nextPlots = prev.plots.map((plot, idx) => {
          if (idx >= prev.unlockedPlots || !plot.cropId) return plot;
          const crop = CROP_MAP[plot.cropId];
          if (!canGrow || totalGrowthFactor <= 0) return plot;

          const compostMult = plot.hasCompost ? 1.1 : 1.0;
          const drinkMult = plot.hasNutritionDrink ? 1.5 : 1.0;
          const gained =
            totalGrowthFactor * compostMult * drinkMult * worldBonusesRef.current.growthMult;

          if (plot.growthPoints < crop.requiredPoints) {
            const needed = crop.requiredPoints - plot.growthPoints;
            const toGrowth = Math.min(needed, gained);
            const overflow = Math.max(0, gained - needed);
            const nextPts = plot.growthPoints + toGrowth;
            const nextPremiumPts = Math.min(MAX_PREMIUM_POINTS, (plot.premiumPoints || 0) + overflow);
            totalPointsApplied += toGrowth + overflow;
            return {
              ...plot,
              growthPoints: nextPts,
              premiumPoints: nextPremiumPts,
            };
          }

          // Already 100% grown -> continue ripening into Premium Vegetable!
          const prevPrem = plot.premiumPoints || 0;
          if (prevPrem >= MAX_PREMIUM_POINTS) return plot;

          const prevTier = getPremiumTierInfo(prevPrem).tier;
          const nextPremiumPts = Math.min(MAX_PREMIUM_POINTS, prevPrem + gained);
          const nextTierInfo = getPremiumTierInfo(nextPremiumPts);
          if (nextTierInfo.tier > prevTier) {
            premiumUpgradeMsg = `${nextTierInfo.label}！${crop.name}がプレミアム熟成（売値×${nextTierInfo.multiplier}倍）！`;
          }
          totalPointsApplied += nextPremiumPts - prevPrem;

          return {
            ...plot,
            premiumPoints: nextPremiumPts,
          };
        });

        const streakInfo = computeUpdatedStreak(
          prev.streakDays,
          prev.lastStreakDate,
          dateKey,
          dateObj
        );

        const prevLog = prev.dailyLogs[dateKey] || {
          date: dateKey,
          keystrokes: 0,
          pointsEarned: 0,
          bestExpressiveness: 0,
          practiceSeconds: 0,
        };

        const nextKeystrokesToday = prevLog.keystrokes + noteOnCount;

        // Warm unlocked Sound Eggs with playing-style telemetry
        const nextEggs = prev.eggs.map((egg, idx) => {
          if (idx >= prev.unlockedEggSlots || totalGrowthFactor <= 0) return egg;
          if (egg.progress >= egg.requiredPoints) return egg;
          const nextProg = Math.min(egg.requiredPoints, egg.progress + totalGrowthFactor);
          return {
            ...egg,
            progress: nextProg,
            highNotes: egg.highNotes + batchHighNotes,
            lowNotes: egg.lowNotes + batchLowNotes,
            chordNotes: egg.chordNotes + batchChordNotes,
            expressiveSum: egg.expressiveSum + breakdown.total * noteOnCount,
            sampleCount: egg.sampleCount + noteOnCount,
          };
        });

        // Earn Note Coins directly from playing (~0.2G/keystroke -> ~1,000..1,800G per 20min / 5,000 keys)
        let spiritCoinPct = 0;
        for (const spId of prev.roomSpirits) {
          const owned = prev.spirits[spId];
          const spec = SPIRIT_MAP[spId];
          if (owned && spec) {
            spiritCoinPct += RARITY_STYLE[spec.rarity].coinBonus + (owned.stars - 1) * 3;
          }
        }
        let coinEarned = 0;
        if (totalGrowthFactor > 0) {
          const exactCoins =
            noteOnCount *
            0.2 *
            (1 + spiritCoinPct / 100) *
            (breakdown.rank === 'master'
              ? 1.5
              : breakdown.rank === 'premium'
                ? 1.25
                : 1.0) *
            (spamDetected ? 0.1 : 1.0);
          coinRemainderRef.current += exactCoins;
          coinEarned = Math.floor(coinRemainderRef.current);
          coinRemainderRef.current -= coinEarned;
        }

        // Gacha Ticket Reward: +1 ticket for every 20 minutes (1200 seconds) of practice today!
        const nextPracticeSecondsToday = (prevLog.practiceSeconds ?? 0) + addedPracticeSec;
        const prevClaimed =
          prev.ticketMilestoneDate === dateKey ? prev.ticketMilestonesClaimed : [];
        const nextClaimed = [...prevClaimed];
        let ticketsAdded = 0;
        const reached20MinBlocks = Math.floor(nextPracticeSecondsToday / 1200);
        for (let block = 1; block <= reached20MinBlocks; block++) {
          if (!nextClaimed.includes(block)) {
            nextClaimed.push(block);
            ticketsAdded += 1;
            ticketRewardMsg = `🎟️ 練習 ${block * 20}分達成！ガチャチケット +1枚ゲット！`;
          }
        }

        const prevMascot = getMascotProgress(prev.mascotExp);
        const isFirstToday = prev.lastDailyBonusDate !== dateKey;
        const dailyBonus = isFirstToday ? 300 : 0;
        if (isFirstToday) dailyBonusGranted = true;
        const nextMascotExp = prev.mascotExp + baseNoteExp + dailyBonus;
        const nextMascot = getMascotProgress(nextMascotExp);
        if (nextMascot.stage.stage > prevMascot.stage.stage) {
          levelUpMsg = `✨ ピノまるが進化！「${nextMascot.stage.name}」(Lv.${nextMascot.level}) になったよ！`;
        } else if (nextMascot.level > prevMascot.level) {
          levelUpMsg = `🎉 ピノまるが Lv.${nextMascot.level} にレベルアップ！`;
        }

        return {
          ...prev,
          coins: prev.coins + coinEarned,
          plots: nextPlots,
          eggs: nextEggs,
          gachaTickets: prev.gachaTickets + ticketsAdded,
          ticketMilestoneDate: dateKey,
          ticketMilestonesClaimed: nextClaimed,
          lastPracticedAt: nextLastPracticedAt,
          recoveryKeystrokes: nextRecovery,
          streakDays: streakInfo.streakDays,
          lastStreakDate: streakInfo.lastStreakDate,
          totalKeystrokes: prev.totalKeystrokes + noteOnCount,
          mascotExp: nextMascotExp,
          lastDailyBonusDate: isFirstToday ? dateKey : prev.lastDailyBonusDate,
          dailyLogs: {
            ...prev.dailyLogs,
            [dateKey]: {
              date: dateKey,
              keystrokes: nextKeystrokesToday,
              pointsEarned: prevLog.pointsEarned + totalPointsApplied,
              bestExpressiveness: Math.max(prevLog.bestExpressiveness, breakdown.total),
              practiceSeconds: (prevLog.practiceSeconds ?? 0) + addedPracticeSec,
            },
          },
        };
      });

      if (levelUpMsg) {
        playSfx('levelUp');
        showToast(levelUpMsg);
      } else if (ticketRewardMsg) {
        playSfx('harvestPremium');
        showToast(ticketRewardMsg);
      } else if (premiumUpgradeMsg) {
        playSfx('harvestPremium');
        showToast(premiumUpgradeMsg);
      } else if (recoveredNow) {
        playSfx('drink');
        showToast('💧 100打鍵達成！畑が元気を取り戻しました！');
      } else if (dailyBonusGranted) {
        showToast('🌟 本日の初練習ボーナス！ピノまるに +300 EXP！');
      }
    },
    [showToast, spawnParticles]
  );

  // BLE-MIDI connect / disconnect
  const connectBluetooth = useCallback(
    async (options?: { acceptAllDevices?: boolean }) => {
      setBleError(null);
      setBleConnecting(true);
      try {
        bleConnectionRef.current?.disconnect();
        const conn = await connectBleMidi(
          (events) => {
            setMidiPacketCount((c) => c + events.length);
            processMidiEvents(events);
          },
          () => {
            setBleConnected(false);
            setBleDeviceName(null);
            bleConnectionRef.current = null;
            setBleProgress({
              step: 'idle',
              message: '接続が切れました。再接続してください。',
            });
            showToast('Bluetooth MIDIの接続が切れました');
          },
          {
            acceptAllDevices: options?.acceptAllDevices,
            onProgress: (p) => setBleProgress(p),
          }
        );
        bleConnectionRef.current = conn;
        acousticMicRef.current?.stop();
        setMicConnected(false);
        setMicLevel(0);
        setBleConnected(true);
        setBleDeviceName(conn.deviceName);
        showToast(`🎹 ${conn.deviceName} に接続しました！`);
      } catch (err) {
        const msg = formatBleError(err);
        setBleError(msg);
        setBleProgress({ step: 'error', message: msg });
        showToast(msg);
      } finally {
        setBleConnecting(false);
      }
    },
    [processMidiEvents, showToast]
  );

  const connectViaWebMidi = useCallback(async () => {
    setBleError(null);
    setBleConnecting(true);
    try {
      bleConnectionRef.current?.disconnect();
      const conn = await connectWebMidi(
        (events) => {
          setMidiPacketCount((c) => c + events.length);
          processMidiEvents(events);
        },
        (p) => setBleProgress(p)
      );
      bleConnectionRef.current = conn;
      acousticMicRef.current?.stop();
      setMicConnected(false);
      setMicLevel(0);
      setBleConnected(true);
      setBleDeviceName(conn.deviceName);
      showToast(`🎹 ${conn.deviceName} に接続しました！`);
    } catch (err) {
      const msg = formatBleError(err);
      setBleError(msg);
      setBleProgress({ step: 'error', message: msg });
      showToast(msg);
    } finally {
      setBleConnecting(false);
    }
  }, [processMidiEvents, showToast]);

  const connectViaWsBridge = useCallback(
    async (url = 'ws://localhost:8765') => {
      setBleError(null);
      setBleConnecting(true);
      try {
        bleConnectionRef.current?.disconnect();
        const conn = await connectWsBridge(
          (events) => {
            setMidiPacketCount((c) => c + events.length);
            processMidiEvents(events);
          },
          () => {
            setBleConnected(false);
            setBleDeviceName(null);
            bleConnectionRef.current = null;
            setBleProgress({
              step: 'idle',
              message: 'Pythonブリッジとの接続が切れました。',
            });
            showToast('Pythonブリッジとの接続が切れました');
          },
          {
            url,
            onProgress: (p) => setBleProgress(p),
            onDeviceNameChange: (name) => setBleDeviceName(name),
          }
        );
        bleConnectionRef.current = conn;
        acousticMicRef.current?.stop();
        setMicConnected(false);
        setMicLevel(0);
        setBleConnected(true);
        setBleDeviceName(conn.deviceName);
        showToast('🔌 Python BLE-MIDIブリッジに接続しました！');
      } catch (err) {
        const msg = formatBleError(err);
        setBleError(msg);
        setBleProgress({ step: 'error', message: msg });
        showToast(msg);
      } finally {
        setBleConnecting(false);
      }
    },
    [processMidiEvents, showToast]
  );

  const disconnectBluetooth = useCallback(() => {
    bleConnectionRef.current?.disconnect();
    bleConnectionRef.current = null;
    setBleConnected(false);
    setBleDeviceName(null);
    setBleProgress({ step: 'idle', message: '切断しました' });
    showToast('Bluetooth MIDIを切断しました');
  }, [showToast]);

  // Acoustic Piano Microphone connect / disconnect (farm growth & Pinomaru EXP only)
  const connectAcousticMic = useCallback(async () => {
    setMicError(null);
    try {
      // Stop BLE-MIDI if active so keystrokes are never double-counted
      if (bleConnectionRef.current) {
        bleConnectionRef.current.disconnect();
        bleConnectionRef.current = null;
        setBleConnected(false);
        setBleDeviceName(null);
      }

      if (!acousticMicRef.current) {
        acousticMicRef.current = new AcousticPianoMic();
      }
      acousticMicRef.current.setSensitivity(micSensitivity);

      await acousticMicRef.current.start({
        onStrike: (strike) => {
          processMidiEvents(
            [
              {
                type: 'noteOn',
                note: strike.note,
                velocity: strike.velocity,
                timestamp: strike.timestamp,
                bleTimestamp: 0,
              },
            ],
            { farmOnly: true }
          );
        },
        onLevel: (level) => {
          setMicLevel(level);
        },
      });

      setMicConnected(true);
      showToast('🎤 アコースティックピアノ（マイク入力）を開始しました！');
    } catch (err) {
      const msg = formatMicError(err);
      setMicError(msg);
      setMicConnected(false);
      setMicLevel(0);
      showToast(msg);
    }
  }, [micSensitivity, processMidiEvents, showToast]);

  const disconnectAcousticMic = useCallback(() => {
    acousticMicRef.current?.stop();
    setMicConnected(false);
    setMicLevel(0);
    setMicError(null);
    showToast('🎤 マイク入力を停止しました');
  }, [showToast]);

  const updateMicSensitivity = useCallback((value: number) => {
    const clamped = Math.max(0.1, Math.min(1.0, value));
    setMicSensitivity(clamped);
    acousticMicRef.current?.setSensitivity(clamped);
  }, []);

  // Cleanup BLE, mic, playback & metronome on unmount
  useEffect(() => {
    return () => {
      bleConnectionRef.current?.disconnect();
      acousticMicRef.current?.stop();
      playbackEngineRef.current?.stop();
      pinomaruPlayerRef.current?.stop();
      metronomeEngineRef.current?.stop();
    };
  }, []);

  // ---- Metronome & Rhythm Actions ----

  const updateMetronomeBpm = useCallback((nextBpm: number) => {
    const clamped = Math.max(40, Math.min(208, Math.round(nextBpm)));
    setMetronomeBpm(clamped);
    metronomeEngineRef.current?.setParams(clamped, metronomeBeatsRef.current);
  }, []);

  const updateMetronomeBeats = useCallback((beats: number) => {
    setMetronomeBeats(beats);
    metronomeEngineRef.current?.setParams(metronomeBpmRef.current, beats);
  }, []);

  const startMetronome = useCallback(() => {
    rhythmHitsRef.current = [];
    rhythmComboRef.current = 0;
    rhythmMaxComboRef.current = 0;
    lastRhythmOnsetPerfRef.current = 0;
    setLastRhythmHit(null);
    setRhythmCombo(0);
    setLiveRhythmCount(0);
    setLastMetronomeResult(null);

    metronomeRunningRef.current = true;
    setMetronomeRunning(true);
    metronomeEngineRef.current?.start(
      metronomeBpmRef.current,
      metronomeBeatsRef.current,
      (beatIdx) => {
        setMetronomeCurrentBeat(beatIdx);
      }
    );
  }, []);

  const stopMetronome = useCallback(() => {
    if (!metronomeRunningRef.current) return;
    metronomeRunningRef.current = false;
    setMetronomeRunning(false);
    setMetronomeCurrentBeat(-1);
    metronomeEngineRef.current?.stop();

    const result = buildMetronomeSessionResult(
      rhythmHitsRef.current,
      metronomeBpmRef.current,
      metronomeBeatsRef.current,
      metronomeSubdivisionRef.current,
      rhythmMaxComboRef.current
    );

    if (result) {
      setLastMetronomeResult(result);
      setState((prev) => ({
        ...prev,
        rhythmHistory: [result, ...prev.rhythmHistory].slice(0, 20),
      }));
      showToast(`🎵 リズム採点：${result.score}点（ランク ${result.grade}）！`);
    }
  }, [showToast]);

  const dismissMetronomeResult = useCallback(() => {
    setLastMetronomeResult(null);
  }, []);

  // ---- Recording & Playback Actions ----

  const stopPlayback = useCallback(() => {
    playbackEngineRef.current?.stop();
    setPlayingRecordingId(null);
    setPlaybackProgress(0);
  }, []);

  const startRecording = useCallback(() => {
    stopPlayback();
    recordingStartPerfRef.current = performance.now();
    recordingBleLastTsRef.current = null;
    recordingBleClockOffsetMsRef.current = 0;
    recordingLastArrivalPerfRef.current = 0;
    recordingEventsRef.current = [];
    recordingNotesRef.current = 0;
    isRecordingRef.current = true;
    setRecordingElapsedMs(0);
    setRecordingNoteCount(0);
    setIsRecording(true);
    showToast('🔴 演奏の録音を開始しました！');
  }, [stopPlayback, showToast]);

  const stopRecording = useCallback(() => {
    if (!isRecordingRef.current) return;
    isRecordingRef.current = false;
    setIsRecording(false);

    const rawEvents = recordingEventsRef.current;
    const noteCount = recordingNotesRef.current;

    if (noteCount === 0 || rawEvents.length === 0) {
      showToast('鍵盤が弾かれなかったため録音を破棄しました');
      return;
    }

    // Trim long leading silence (keep up to 200ms lead-in)
    const firstOffset = rawEvents[0].offsetMs;
    const trimShift = firstOffset > 200 ? firstOffset - 200 : 0;
    const trimmedEvents = rawEvents.map((ev) => ({
      ...ev,
      offsetMs: Math.max(0, ev.offsetMs - trimShift),
    }));
    const lastOffset = trimmedEvents[trimmedEvents.length - 1].offsetMs;
    const durationMs = Math.max(800, lastOffset + 400);

    const now = new Date();
    const title = `${now.getMonth() + 1}/${now.getDate()} ${now
      .getHours()
      .toString()
      .padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')} の演奏`;

    const newRec: PracticeRecording = {
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      recordedAt: now.getTime(),
      durationMs,
      noteCount,
      expressivenessScore: expressiveness.total,
      qualityRank: expressiveness.rank,
      events: trimmedEvents,
    };

    setState((prev) => ({
      ...prev,
      recordings: [newRec, ...prev.recordings].slice(0, 30),
    }));

    showToast(`🎙️ 「${title}」を保存しました！（${noteCount}音）`);
  }, [expressiveness.rank, expressiveness.total, showToast]);

  const playRecording = useCallback(
    (recordingId: string) => {
      if (playingRecordingId === recordingId) {
        stopPlayback();
        return;
      }
      const target = state.recordings.find((r) => r.id === recordingId);
      if (!target) return;

      setPlayingRecordingId(recordingId);
      setPlaybackProgress(0);
      const sendMidiFn =
        bleConnected && recordingOutputTarget === 'piano' && bleConnectionRef.current
          ? bleConnectionRef.current.sendMidi
          : undefined;

      playbackEngineRef.current?.play(
        target,
        playbackTone,
        (ratio) => setPlaybackProgress(ratio),
        () => {
          setPlayingRecordingId(null);
          setPlaybackProgress(0);
        },
        sendMidiFn
      );
    },
    [bleConnected, playbackTone, playingRecordingId, recordingOutputTarget, state.recordings, stopPlayback]
  );

  const sendBleMidi = useCallback(
    (bytes: number[]) => {
      if (bleConnected && bleConnectionRef.current) {
        bleConnectionRef.current.sendMidi(bytes);
      }
    },
    [bleConnected]
  );

  const stopPinomaruSong = useCallback(() => {
    pinomaruPlayerRef.current?.stop();
    setPlayingPinomaruStage(null);
    setPinomaruSongLoading(false);
    setPinomaruSongProgress(0);
  }, []);

  const playPinomaruSong = useCallback(
    (stage: number) => {
      if (playingPinomaruStage === stage) {
        stopPinomaruSong();
        return;
      }
      const song = PINOMARU_SONGS.find((s) => s.stage === stage);
      if (!song) return;

      stopPlayback();
      stopPinomaruSong();
      setPlayingPinomaruStage(stage);
      setPinomaruSongProgress(0);

      const sendMidiFn =
        bleConnected && bleConnectionRef.current
          ? (status: number, data1: number, data2: number) => {
              bleConnectionRef.current?.sendMidi([status, data1, data2]);
            }
          : undefined;

      void pinomaruPlayerRef.current?.play(song, {
        sendMidi: sendMidiFn,
        onLoadingChange: (loading) => setPinomaruSongLoading(loading),
        onProgress: (ratio) => setPinomaruSongProgress(ratio),
        onEnded: () => {
          setPlayingPinomaruStage(null);
          setPinomaruSongLoading(false);
          setPinomaruSongProgress(0);
        },
      });
    },
    [bleConnected, playingPinomaruStage, stopPinomaruSong, stopPlayback]
  );

  const deleteRecording = useCallback(
    (recordingId: string) => {
      if (playingRecordingId === recordingId) {
        stopPlayback();
      }
      setState((prev) => ({
        ...prev,
        recordings: prev.recordings.filter((r) => r.id !== recordingId),
      }));
      showToast('録音を削除しました');
    },
    [playingRecordingId, stopPlayback, showToast]
  );

  const renameRecording = useCallback((recordingId: string, newTitle: string) => {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      recordings: prev.recordings.map((r) =>
        r.id === recordingId ? { ...r, title: trimmed } : r
      ),
    }));
  }, []);

  // ---- Farm / Shop / Market Actions ----

  const plantSeed = useCallback(
    (plotIndex: number, cropId: CropId) => {
      setState((prev) => {
        const plot = prev.plots[plotIndex];
        if (!plot || plot.cropId !== null || plotIndex >= prev.unlockedPlots) return prev;
        if ((prev.seeds[cropId] || 0) <= 0) return prev;

        const nextPlots = [...prev.plots];
        nextPlots[plotIndex] = {
          ...plot,
          cropId,
          growthPoints: 0,
          premiumPoints: 0,
          witherPenalty: false,
          hasNutritionDrink: false,
          plantedAt: Date.now(),
        };

        return {
          ...prev,
          plots: nextPlots,
          seeds: {
            ...prev.seeds,
            [cropId]: prev.seeds[cropId] - 1,
          },
        };
      });
      playSfx('plant');
      showToast(`🌱 ${CROP_MAP[cropId].name}のタネを植えました！`);
    },
    [showToast]
  );

  const harvestPlot = useCallback(
    (plotIndex: number) => {
      const plot = state.plots[plotIndex];
      if (!plot || !plot.cropId) return;
      if (farmHealth.status === 'withered') {
        showToast('枯れてしまった作物は収穫できません…抜いてたい肥にしましょう');
        return;
      }
      const crop = CROP_MAP[plot.cropId];
      if (plot.growthPoints < crop.requiredPoints) return;

      const baseRank = expressiveness.rank;
      const finalRank = plot.witherPenalty ? downgradeQualityRank(baseRank) : baseRank;
      const premiumInfo = getPremiumTierInfo(plot.premiumPoints || 0);

      setState((prev) => {
        const currentPlot = prev.plots[plotIndex];
        if (!currentPlot || !currentPlot.cropId) return prev;
        const cId = currentPlot.cropId;

        const nextPlots = [...prev.plots];
        nextPlots[plotIndex] = {
          ...currentPlot,
          cropId: null,
          growthPoints: 0,
          premiumPoints: 0,
          hasCompost: false, // consumed on harvest
          hasNutritionDrink: false, // consumed on harvest
          witherPenalty: false,
          plantedAt: null,
        };

        const prevEnc = prev.encyclopedia[cId];
        const harvestExp = Math.round(
          50 * QUALITY_MAP[finalRank].multiplier * premiumInfo.multiplier
        );
        return {
          ...prev,
          plots: nextPlots,
          mascotExp: prev.mascotExp + harvestExp,
          basket: [
            {
              id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              cropId: cId,
              quality: finalRank,
              premiumTier: premiumInfo.tier,
              harvestedAt: Date.now(),
            },
            ...prev.basket,
          ],
          encyclopedia: {
            ...prev.encyclopedia,
            [cId]: {
              cropId: cId,
              harvestCount: prevEnc.harvestCount + 1,
              bestQuality: getBetterQualityRank(prevEnc.bestQuality, finalRank),
            },
          },
        };
      });

      const premLabel = premiumInfo.tier > 0 ? `【${premiumInfo.label}】` : '';
      playSfx(premiumInfo.tier > 0 ? 'harvestPremium' : 'harvest');
      showToast(
        `🎉 ${premLabel}【${QUALITY_MAP[finalRank].label}】${crop.name}を収穫しました！`
      );
    },
    [state.plots, farmHealth.status, expressiveness.rank, showToast]
  );

  const clearWitheredPlot = useCallback(
    (plotIndex: number) => {
      const currentNow = Date.now();
      setState((prev) => {
        const nextPlots = [...prev.plots];
        const target = nextPlots[plotIndex];
        if (!target || !target.cropId) return prev;
        nextPlots[plotIndex] = {
          ...target,
          cropId: null,
          growthPoints: 0,
          premiumPoints: 0,
          hasCompost: true, // Compost bonus +10% for next crop!
          hasNutritionDrink: false,
          witherPenalty: false,
          plantedAt: null,
        };
        // If no other withered crops remain, reset lastPracticedAt so new crops start fresh
        const anyCropLeft = nextPlots.some((p, i) => i < prev.unlockedPlots && p.cropId !== null);
        return {
          ...prev,
          plots: nextPlots,
          lastPracticedAt: anyCropLeft ? prev.lastPracticedAt : currentNow,
          recoveryKeystrokes: anyCropLeft ? prev.recoveryKeystrokes : 0,
        };
      });
      showToast('🌿 枯れた作物を抜きました！たい肥が残り、次の作物の成長が+10%になります');
    },
    [showToast]
  );

  const applyNutritionDrink = useCallback(
    (plotIndex: number) => {
      if (state.nutritionDrinksOwned <= 0) {
        showToast('栄養ドリンクを持っていません（ショップで購入できます）');
        return;
      }
      setState((prev) => {
        const plot = prev.plots[plotIndex];
        if (!plot || !plot.cropId || plot.hasNutritionDrink || prev.nutritionDrinksOwned <= 0) {
          return prev;
        }
        const nextPlots = [...prev.plots];
        nextPlots[plotIndex] = { ...plot, hasNutritionDrink: true };
        return {
          ...prev,
          plots: nextPlots,
          nutritionDrinksOwned: prev.nutritionDrinksOwned - 1,
        };
      });
      playSfx('drink');
      showToast('⚡ 栄養ドリンクをあげました！収穫まで成長1.5倍！');
    },
    [state.nutritionDrinksOwned, showToast]
  );

  const sellBasketItem = useCallback(
    (itemId: string) => {
      const item = state.basket.find((b) => b.id === itemId);
      if (!item) return;
      const { price, isBooming } = getSellPrice(
        item.cropId,
        item.quality,
        boomingCrops,
        item.premiumTier,
        worldBonuses.sellMult
      );
      setState((prev) => ({
        ...prev,
        coins: prev.coins + price,
        basket: prev.basket.filter((b) => b.id !== itemId),
      }));
      playSfx('coin');
      showToast(
        `💰 ${CROP_MAP[item.cropId].name}を ${price.toLocaleString()}G で売却！${isBooming ? '（高騰ボーナス！）' : ''}`
      );
    },
    [state.basket, boomingCrops, worldBonuses.sellMult, showToast]
  );

  const sellAllBasket = useCallback(() => {
    if (state.basket.length === 0) return;
    let total = 0;
    for (const item of state.basket) {
      total += getSellPrice(
        item.cropId,
        item.quality,
        boomingCrops,
        item.premiumTier,
        worldBonuses.sellMult
      ).price;
    }
    const count = state.basket.length;
    setState((prev) => ({
      ...prev,
      coins: prev.coins + total,
      basket: [],
    }));
    playSfx('coin');
    showToast(`💰 ${count}品をまとめて ${total.toLocaleString()}G で売却しました！`);
  }, [state.basket, boomingCrops, worldBonuses.sellMult, showToast]);

  const buySeed = useCallback(
    (cropId: CropId, quantity = 1) => {
      const crop = CROP_MAP[cropId];
      const cost = crop.seedPrice * quantity;
      if (state.coins < cost) {
        showToast('コインが足りません！');
        return;
      }
      setState((prev) => {
        if (prev.coins < cost) return prev;
        return {
          ...prev,
          coins: prev.coins - cost,
          seeds: {
            ...prev.seeds,
            [cropId]: (prev.seeds[cropId] || 0) + quantity,
          },
        };
      });
      playSfx('coin');
      showToast(`🌱 ${crop.name}のタネを${quantity}個購入しました！`);
    },
    [state.coins, showToast]
  );

  const nextPlotPrice =
    state.unlockedPlots < MAX_PLOTS
      ? PLOT_EXPANSION_PRICES[state.unlockedPlots - 2] ?? null
      : null;

  const expandPlot = useCallback(() => {
    if (nextPlotPrice === null) return;
    if (state.coins < nextPlotPrice) {
      showToast('コインが足りません！');
      return;
    }
    setState((prev) => {
      if (prev.unlockedPlots >= MAX_PLOTS) return prev;
      const price = PLOT_EXPANSION_PRICES[prev.unlockedPlots - 2];
      if (prev.coins < price) return prev;
      return {
        ...prev,
        coins: prev.coins - price,
        unlockedPlots: prev.unlockedPlots + 1,
      };
    });
    playSfx('levelUp');
    showToast(`🏡 畑の区画が広がりました！（${state.unlockedPlots + 1}マス）`);
  }, [nextPlotPrice, state.coins, state.unlockedPlots, showToast]);

  const buyProtection = useCallback(
    (kind: 'sprinkler' | 'greenhouse') => {
      const item = SHOP_ITEMS[kind];
      if (state.coins < item.price) {
        showToast('コインが足りません！');
        return;
      }
      const durationMs = item.durationHours * 60 * 60 * 1000;
      const baseTime = Math.max(Date.now(), state.protectionUntil || 0);
      setState((prev) => {
        if (prev.coins < item.price) return prev;
        return {
          ...prev,
          coins: prev.coins - item.price,
          protectionUntil: baseTime + durationMs,
          protectionLabel: item.name,
          lastPracticedAt: Date.now(),
          recoveryKeystrokes: 0,
        };
      });
      playSfx('drink');
      showToast(`🛡️ ${item.name}を設置しました！`);
    },
    [state.coins, state.protectionUntil, showToast]
  );

  const buyNutritionDrink = useCallback(() => {
    const item = SHOP_ITEMS.nutritionDrink;
    if (state.coins < item.price) {
      showToast('コインが足りません！');
      return;
    }
    setState((prev) => {
      if (prev.coins < item.price) return prev;
      return {
        ...prev,
        coins: prev.coins - item.price,
        nutritionDrinksOwned: prev.nutritionDrinksOwned + 1,
      };
    });
    playSfx('coin');
    showToast('⚡ 栄養ドリンクを購入しました！畑タブから野菜に使えます');
  }, [state.coins, showToast]);

  const resetGameData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    noteWindowRef.current = [];
    pedalEventsRef.current = [];
    activeNotesRef.current.clear();
    setExpressiveness(evaluateExpressiveness([], []));
    setDebugMinutes(null);
    setState(createInitialState(Date.now()));
    showToast('データを初期化しました');
  }, [showToast]);

  // ---- Debug Simulation Helpers ----

  const simulateNote = useCallback(
    (note: number, velocity: number, holdMs = 280) => {
      const ts = Date.now();
      processMidiEvents([
        { type: 'noteOn', note, velocity, timestamp: ts, bleTimestamp: ts & 0x1fff },
      ]);
      window.setTimeout(() => {
        const offTs = Date.now();
        processMidiEvents(
          [{ type: 'noteOff', note, velocity: 0, timestamp: offTs, bleTimestamp: offTs & 0x1fff }],
          { suppressParticles: true }
        );
      }, holdMs);
    },
    [processMidiEvents]
  );

  const simulateChord = useCallback(
    (notes: number[], velocity: number, holdMs = 350) => {
      const ts = Date.now();
      const onEvents: MidiEvent[] = notes.map((note, idx) => ({
        type: 'noteOn',
        note,
        velocity: Math.max(1, Math.min(127, velocity + (idx % 2 === 0 ? 5 : -5))),
        timestamp: ts + idx * 8,
        bleTimestamp: (ts + idx * 8) & 0x1fff,
      }));
      processMidiEvents(onEvents);
      window.setTimeout(() => {
        const offTs = Date.now();
        processMidiEvents(
          notes.map((note) => ({
            type: 'noteOff' as const,
            note,
            velocity: 0,
            timestamp: offTs,
            bleTimestamp: offTs & 0x1fff,
          })),
          { suppressParticles: true }
        );
      }, holdMs);
    },
    [processMidiEvents]
  );

  const simulateDamper = useCallback(
    (pressed: boolean) => {
      const ts = Date.now();
      processMidiEvents(
        [
          {
            type: 'damper',
            value: pressed ? 127 : 0,
            pressed,
            timestamp: ts,
            bleTimestamp: ts & 0x1fff,
          },
        ],
        { suppressParticles: true }
      );
    },
    [processMidiEvents]
  );

  const simulateHundredKeystrokes = useCallback(
    (expressive = true) => {
      const baseTs = Date.now();
      const events: MidiEvent[] = [];
      const leftNotes = [48, 52, 55, 53, 50, 47, 57, 45];
      const rightNotes = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76];

      for (let i = 0; i < 100; i++) {
        const ts = baseTs + i * 30;
        if (expressive && i % 16 === 0) {
          events.push({
            type: 'damper',
            value: 127,
            pressed: true,
            timestamp: ts,
            bleTimestamp: ts & 0x1fff,
          });
        } else if (expressive && i % 16 === 10) {
          events.push({
            type: 'damper',
            value: 0,
            pressed: false,
            timestamp: ts,
            bleTimestamp: ts & 0x1fff,
          });
        }

        const isLeft = expressive ? i % 2 === 0 : false;
        const pool = isLeft ? leftNotes : rightNotes;
        const note = pool[i % pool.length];
        const velocity = expressive
          ? Math.round(45 + 65 * Math.abs(Math.sin(i * 0.35)))
          : 80;

        events.push({
          type: 'noteOn',
          note,
          velocity,
          timestamp: ts,
          bleTimestamp: ts & 0x1fff,
        });

        // For expressive mode, release slightly after next note starts (legato/chord overlap)
        if (!expressive || i % 3 === 0) {
          events.push({
            type: 'noteOff',
            note,
            velocity: 0,
            timestamp: ts + 25,
            bleTimestamp: (ts + 25) & 0x1fff,
          });
        }
      }

      // Release any lingering notes at the end
      for (const n of [...leftNotes, ...rightNotes]) {
        events.push({
          type: 'noteOff',
          note: n,
          velocity: 0,
          timestamp: baseTs + 3100,
          bleTimestamp: (baseTs + 3100) & 0x1fff,
        });
      }

      processMidiEvents(events, { suppressParticles: true });
      spawnParticles(4, timePowerRef.current.isSleepTime);
      showToast(
        expressive
          ? '🎹 表現力豊かな100打鍵をシミュレートしました！'
          : '🎹 100打鍵をシミュレートしました！'
      );
    },
    [processMidiEvents, spawnParticles, showToast]
  );

  const advance24Hours = useCallback(() => {
    const ms24h = 24 * 60 * 60 * 1000;
    setState((prev) => ({
      ...prev,
      lastPracticedAt: prev.lastPracticedAt - ms24h,
      protectionUntil: prev.protectionUntil ? prev.protectionUntil - ms24h : null,
    }));
    showToast('⏩ 24時間経過させました（枯れ状態を確認できます）');
  }, [showToast]);

  const addDebugMascotExp = useCallback(
    (amount: number) => {
      let msg = `✨ ピノまるに +${amount.toLocaleString()} EXP！`;
      setState((prev) => {
        const before = getMascotProgress(prev.mascotExp);
        const nextExp = prev.mascotExp + amount;
        const after = getMascotProgress(nextExp);
        if (after.stage.stage > before.stage.stage) {
          msg = `✨ ピノまるが進化！「${after.stage.name}」(Lv.${after.level}) になったよ！`;
        } else if (after.level > before.level) {
          msg = `🎉 ピノまるが Lv.${after.level} にレベルアップ！`;
        }
        return { ...prev, mascotExp: nextExp };
      });
      showToast(msg);
    },
    [showToast]
  );

  const addDebugCoins = useCallback(
    (amount: number) => {
      setState((prev) => ({ ...prev, coins: prev.coins + amount }));
      showToast(`💰 テスト用コイン +${amount.toLocaleString()}G！`);
    },
    [showToast]
  );

  const recordBounceHighScore = useCallback(
    (score: number) => {
      if (score <= 0) return;
      let isNewRecord = false;
      setState((prev) => {
        if (score > prev.bounceHighScore) {
          isNewRecord = true;
          return { ...prev, bounceHighScore: score };
        }
        return prev;
      });
      if (isNewRecord) {
        playSfx('levelUp');
        showToast(`🏆 ぴあのポン！新記録 ${score.toLocaleString()}点！`);
      }
    },
    [showToast]
  );

  const recordCoinJumpHighScore = useCallback(
    (score: number) => {
      if (score <= 0) return;
      let isNewRecord = false;
      setState((prev) => {
        if (score > prev.coinJumpHighScore) {
          isNewRecord = true;
          return { ...prev, coinJumpHighScore: score };
        }
        return prev;
      });
      if (isNewRecord) {
        playSfx('levelUp');
        showToast(`🪙 コインジャンプ新記録 ${score.toLocaleString()}点！`);
      }
    },
    [showToast]
  );

  const recordMarioStageClear = useCallback(
    (stageCode: string) => {
      setState((prev) => {
        const nextCodes = prev.marioClearedCodes.includes(stageCode)
          ? prev.marioClearedCodes
          : [...prev.marioClearedCodes, stageCode];
        return {
          ...prev,
          marioClearedCodes: nextCodes,
          marioClearedStage: Math.max(prev.marioClearedStage, nextCodes.length),
        };
      });
      playSfx('levelUp');
      showToast(
        stageCode === '3-5'
          ? '👑 大魔王クッパ完全撃破！！最強ピアノマスター誕生！！'
          : stageCode.endsWith('-5')
            ? `🔥 STAGE ${stageCode} クッパ撃破おめでとう！！`
            : `🏁 STAGE ${stageCode} クリア！`
      );
    },
    [showToast]
  );

  const travelToDestination = useCallback(
    (destId: DestinationId) => {
      const dest = DESTINATION_MAP[destId];
      if (!dest) return;

      const alreadyUnlocked = state.unlockedDestinations.includes(destId);
      if (alreadyUnlocked) {
        setState((prev) => ({ ...prev, currentDestination: destId }));
        playSfx('tap');
        showToast(`${dest.flag} ${dest.name}へお出かけしました！`);
        return;
      }

      if (state.coins < dest.cost) {
        playSfx('error');
        showToast('コインが足りません！');
        return;
      }

      setState((prev) => {
        if (prev.unlockedDestinations.includes(destId) || prev.coins < dest.cost) {
          return prev;
        }
        return {
          ...prev,
          coins: prev.coins - dest.cost,
          unlockedDestinations: [...prev.unlockedDestinations, destId],
          currentDestination: destId,
          mascotExp: prev.mascotExp + dest.travelExpReward,
        };
      });

      playSfx('travel');
      showToast(
        `✈️ ${dest.flag} ${dest.name}を開拓！${dest.souvenirEmoji}「${dest.souvenirName}」(${dest.bonusLabel}) を獲得！`
      );
    },
    [state.coins, state.unlockedDestinations, showToast]
  );

  // ---- New House, Spirits, Gacha, Deco & Tomodachi Food Actions ----

  const hatchEgg = useCallback(
    (
      slotIndex: number
    ): {
      species: SpiritSpecies;
      isShiny: boolean;
      isNew: boolean;
      newStars: number;
    } | null => {
      const egg = state.eggs[slotIndex];
      if (!egg || egg.progress < egg.requiredPoints) return null;

      const avgExpr = egg.sampleCount > 0 ? egg.expressiveSum / egg.sampleCount : 55;
      const boosted = state.shinyBoostActive;
      const rolled = rollSpiritFromEgg({
        highNotes: egg.highNotes,
        lowNotes: egg.lowNotes,
        chordNotes: egg.chordNotes,
        avgExpressiveness: boosted ? Math.max(avgExpr, 85) : avgExpr,
        skyPhase: timePowerRef.current.skyPhase,
      });
      const species = rolled.species;
      const isShiny = boosted ? rolled.isShiny || Math.random() < 0.42 : rolled.isShiny;

      const existing = state.spirits[species.id];
      const isNew = !existing;
      const newStars = existing ? Math.min(5, existing.stars + 1) : 1;

      setState((prev) => {
        const cur = prev.spirits[species.id];
        const nextOwned = cur
          ? {
              ...cur,
              stars: Math.min(5, cur.stars + 1),
              isShiny: cur.isShiny || isShiny,
            }
          : {
              speciesId: species.id,
              nickname: species.name,
              stars: 1,
              friendship: 10,
              isShiny,
              hatchedAt: Date.now(),
            };

        const nextRoomSpirits =
          !cur && prev.roomSpirits.length < 5
            ? [...prev.roomSpirits, species.id]
            : prev.roomSpirits;

        return {
          ...prev,
          coins: prev.coins + (cur ? 300 : 150),
          shinyBoostActive: false,
          eggs: prev.eggs.map((e, i) =>
            i === slotIndex ? createFreshEgg(slotIndex, Date.now()) : e
          ),
          spirits: {
            ...prev.spirits,
            [species.id]: nextOwned,
          },
          roomSpirits: nextRoomSpirits,
        };
      });

      playSfx(isShiny || species.rarity === 'UR' ? 'harvestPremium' : 'harvest');
      return { species, isShiny, isNew, newStars };
    },
    [state.eggs, state.shinyBoostActive, state.spirits]
  );

  const hostParty = useCallback(
    (tier: 'tea' | 'sweets' | 'fes') => {
      const cfg =
        tier === 'tea'
          ? { name: '☕ ティーパーティー', cost: 800, friend: 15, exp: 150, eggPt: 0 }
          : tier === 'sweets'
            ? { name: '🎂 スイーツパーティー', cost: 2500, friend: 40, exp: 450, eggPt: 600 }
            : { name: '🎇 伝説の音楽フェス', cost: 8000, friend: 100, exp: 1500, eggPt: 1800 };

      if (state.coins < cfg.cost) {
        playSfx('error');
        showToast(`コインが足りません（必要: ${cfg.cost.toLocaleString()} G）`);
        return;
      }

      setState((prev) => {
        const nextSpirits = { ...prev.spirits };
        for (const spId of prev.roomSpirits) {
          if (nextSpirits[spId]) {
            nextSpirits[spId] = {
              ...nextSpirits[spId],
              friendship: Math.min(1000, nextSpirits[spId].friendship + cfg.friend),
            };
          }
        }
        const nextEggs =
          cfg.eggPt > 0
            ? prev.eggs.map((e, idx) =>
                idx < prev.unlockedEggSlots
                  ? { ...e, progress: Math.min(e.requiredPoints, e.progress + cfg.eggPt) }
                  : e
              )
            : prev.eggs;
        return {
          ...prev,
          coins: prev.coins - cfg.cost,
          pinomaruFriendship: Math.min(1000, prev.pinomaruFriendship + cfg.friend),
          mascotExp: prev.mascotExp + cfg.exp,
          spirits: nextSpirits,
          eggs: nextEggs,
        };
      });

      playSfx(tier === 'fes' ? 'levelUp' : 'harvestPremium');
      showToast(
        `${cfg.name}を開催！みんなのなかよし度+${cfg.friend}＆ピノまる+${cfg.exp}EXP！`
      );
    },
    [state.coins, showToast]
  );

  const buyEggWarmer = useCallback(() => {
    const cost = 1500;
    const hasWarming = state.eggs
      .slice(0, state.unlockedEggSlots)
      .some((e) => e.progress < e.requiredPoints);
    if (!hasWarming) {
      playSfx('error');
      showToast('あたため中のタマゴがありません！先にかえしてね');
      return;
    }
    if (state.coins < cost) {
      playSfx('error');
      showToast('コインが足りません（必要: 1,500 G）');
      return;
    }
    setState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      eggs: prev.eggs.map((e, idx) =>
        idx < prev.unlockedEggSlots
          ? { ...e, progress: Math.min(e.requiredPoints, e.progress + 1500) }
          : e
      ),
    }));
    playSfx('drink');
    showToast('🔥 ほっかほかカイロ使用！あたため中の全タマゴ +1,500pt！');
  }, [state.coins, state.eggs, state.unlockedEggSlots, showToast]);

  const buyShinyPowder = useCallback(() => {
    const cost = 4000;
    if (state.shinyBoostActive) {
      showToast('✨ すでにキラキラの粉が効いています！次のタマゴを孵そう');
      return;
    }
    if (state.coins < cost) {
      playSfx('error');
      showToast('コインが足りません（必要: 4,000 G）');
      return;
    }
    setState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      shinyBoostActive: true,
    }));
    playSfx('harvestPremium');
    showToast('✨ キラキラの粉をふりかけた！次のタマゴはキラ色違い＆高レア確率UP！');
  }, [state.coins, state.shinyBoostActive, showToast]);

  /**
   * One-time story event: Dopagaki Thief steals all items & excess coins so the
   * player restarts cleanly under the new 20min / 5,000-keystroke balance, while
   * keeping Pinomaru's level, practice calendar, recordings, and game high scores intact!
   */
  const applyDopagakiHeistReset = useCallback(() => {
    const now = Date.now();
    setState((prev) => ({
      ...prev,
      coins: 1000,
      gachaTickets: 2,
      dailyCoinGachaDate: null,
      dailyCoinGachaPulls: 0,
      shinyBoostActive: false,
      unlockedEggSlots: 1,
      eggs: [createFreshEgg(0, now), createFreshEgg(1, now), createFreshEgg(2, now)],
      spirits: {},
      roomSpirits: [],
      ownedHouseItems: ['wp_forest', 'fl_wood', 'fn_plant', 'fn_stool'],
      ownedOutfits: [...STARTER_OUTFIT_IDS],
      roomLevel: 1,
      roomConfig: {
        wallpaperId: 'wp_forest',
        floorId: 'fl_wood',
        slots: ['fn_plant', 'fn_stool', null, null, null, null, null, null, null, null, null, null],
      },
      pinomaruOutfit: {
        hatId: null,
        faceId: null,
        bodyId: null,
      },
      foods: {
        food_cookie: 2,
      },
    }));
    playSfx('levelUp');
    showToast('🔥 ドパガキどろぼうから取り返す冒険がスタート！（1,000G＆チケ2枚から再開）');
  }, [showToast]);

  const unlockEggSlot = useCallback(() => {
    const nextSlot = state.unlockedEggSlots + 1;
    const price = EGG_SLOT_PRICES[nextSlot];
    if (!price) return;
    if (state.coins < price) {
      playSfx('error');
      showToast(`コインが足りません（必要: ${price.toLocaleString()} G）`);
      return;
    }
    setState((prev) => ({
      ...prev,
      coins: prev.coins - price,
      unlockedEggSlots: nextSlot,
    }));
    playSfx('levelUp');
    showToast(`🥚 音のタマゴを同時に ${nextSlot}個 あたためられるようになりました！`);
  }, [state.coins, state.unlockedEggSlots, showToast]);

  const toggleRoomSpirit = useCallback(
    (speciesId: string) => {
      if (!state.spirits[speciesId]) return;
      const isIn = state.roomSpirits.includes(speciesId);
      if (!isIn && state.roomSpirits.length >= 5) {
        playSfx('error');
        showToast('お部屋に出せる精霊は最大5匹までです！');
        return;
      }
      playSfx('tap');
      setState((prev) => ({
        ...prev,
        roomSpirits: isIn
          ? prev.roomSpirits.filter((id) => id !== speciesId)
          : [...prev.roomSpirits, speciesId],
      }));
    },
    [state.roomSpirits, state.spirits, showToast]
  );

  const renameSpirit = useCallback(
    (speciesId: string, nickname: string) => {
      const trimmed = nickname.trim().slice(0, 12);
      if (!trimmed || !state.spirits[speciesId]) return;
      playSfx('tap');
      setState((prev) => ({
        ...prev,
        spirits: {
          ...prev.spirits,
          [speciesId]: {
            ...prev.spirits[speciesId],
            nickname: trimmed,
          },
        },
      }));
      showToast(`✏️ なまえを「${trimmed}」に変更しました！`);
    },
    [state.spirits, showToast]
  );

  const feedResident = useCallback(
    (target: 'pinomaru' | string, foodId: string): { isFavorite: boolean; gain: number } | null => {
      const food = FOOD_MAP[foodId];
      if (!food) return null;
      const ownedCount = state.foods[foodId] || 0;
      if (ownedCount <= 0) {
        playSfx('error');
        showToast('そのおやつを持っていません！ショップで買おう');
        return null;
      }

      const isPinomaru = target === 'pinomaru';
      const species = !isPinomaru ? SPIRIT_MAP[target] : null;
      const isFavorite = isPinomaru
        ? foodId === 'food_shortcake' || foodId === 'food_gold_tart' || foodId === 'food_pancake'
        : species?.favoriteFoodId === foodId;
      const gain = isFavorite ? food.friendshipGain * 2 : food.friendshipGain;

      setState((prev) => {
        const nextFoods = { ...prev.foods, [foodId]: Math.max(0, (prev.foods[foodId] || 0) - 1) };
        if (isPinomaru) {
          return {
            ...prev,
            foods: nextFoods,
            pinomaruFriendship: Math.min(1000, prev.pinomaruFriendship + gain),
            mascotExp: prev.mascotExp + (isFavorite ? 120 : 50),
          };
        }
        const sp = prev.spirits[target];
        if (!sp) return prev;
        return {
          ...prev,
          foods: nextFoods,
          spirits: {
            ...prev.spirits,
            [target]: {
              ...sp,
              friendship: Math.min(1000, sp.friendship + gain),
            },
          },
          mascotExp: prev.mascotExp + (isFavorite ? 80 : 30),
        };
      });

      playSfx(isFavorite ? 'harvestPremium' : 'pet');
      const targetName = isPinomaru ? 'ピノまる' : state.spirits[target]?.nickname || species?.name || '';
      showToast(
        isFavorite
          ? `😍 ${targetName}の大好物！「${food.name}」でなかよし度 +${gain}！`
          : `😋 ${targetName}が「${food.name}」を喜んで食べたよ！（なかよし度 +${gain}）`
      );
      return { isFavorite, gain };
    },
    [state.foods, state.spirits, showToast]
  );

  const buyFood = useCallback(
    (foodId: string, count = 1) => {
      const food = FOOD_MAP[foodId];
      if (!food) return;
      const totalCost = food.price * count;
      if (state.coins < totalCost) {
        playSfx('error');
        showToast('コインが足りません！');
        return;
      }
      playSfx('coin');
      setState((prev) => ({
        ...prev,
        coins: prev.coins - totalCost,
        foods: {
          ...prev.foods,
          [foodId]: (prev.foods[foodId] || 0) + count,
        },
      }));
      showToast(`${food.emoji} ${food.name} を ${count}個 買いました！`);
    },
    [state.coins, showToast]
  );

  const buySelectShopItem = useCallback(
    (kind: 'house' | 'outfit', itemId: string) => {
      const item = kind === 'house' ? HOUSE_ITEM_MAP[itemId] : OUTFIT_MAP[itemId];
      if (!item) return;
      const alreadyOwned =
        kind === 'house'
          ? state.ownedHouseItems.includes(itemId)
          : state.ownedOutfits.includes(itemId);
      if (alreadyOwned) {
        showToast('すでに持っています！');
        return;
      }
      if (state.coins < item.price) {
        playSfx('error');
        showToast('コインが足りません！');
        return;
      }
      playSfx('coin');
      setState((prev) => ({
        ...prev,
        coins: prev.coins - item.price,
        ownedHouseItems:
          kind === 'house' ? [...prev.ownedHouseItems, itemId] : prev.ownedHouseItems,
        ownedOutfits:
          kind === 'outfit' ? [...prev.ownedOutfits, itemId] : prev.ownedOutfits,
      }));
      showToast(`🛍️ ${item.emoji}「${item.name}」をゲットしました！`);
    },
    [state.coins, state.ownedHouseItems, state.ownedOutfits, showToast]
  );

  const pullGacha = useCallback(
    (
      poolType: 'house' | 'outfit',
      count: 1 | 10,
      useTicket: boolean
    ): Array<{
      id: string;
      name: string;
      emoji: string;
      rarity: 'N' | 'R' | 'SR' | 'UR';
      isNew: boolean;
      bonusFoodEmoji?: string;
    }> | null => {
      const coinCost = count === 10 ? 4500 : 500;
      const usedToday =
        state.dailyCoinGachaDate === todayKey ? state.dailyCoinGachaPulls : 0;

      if (useTicket) {
        if (state.gachaTickets < count) {
          playSfx('error');
          showToast(`ガチャチケットが足りません（必要: ${count}枚）`);
          return null;
        }
      } else {
        if (usedToday + count > 10) {
          playSfx('error');
          showToast(
            `本日のコインガチャ上限（1日10回まで）に達しました！明日また引けるよ（ガチャチケは無制限！）`
          );
          return null;
        }
        if (state.coins < coinCost) {
          playSfx('error');
          showToast(`コインが足りません（必要: ${coinCost.toLocaleString()} G）`);
          return null;
        }
      }

      const pinomaruLv = mascotProgress.level;
      const pool: Array<{ id: string; name: string; emoji: string; rarity: 'N' | 'R' | 'SR' | 'UR' }> =
        poolType === 'house'
          ? ALL_HOUSE_ITEMS.filter(
              (i) => i.price > 0 && (i.minPinomaruLevel ?? 1) <= pinomaruLv
            )
          : OUTFITS.filter((o) => o.price > 0 && (o.minPinomaruLevel ?? 1) <= pinomaruLv);

      const ownedSet = new Set(
        poolType === 'house' ? state.ownedHouseItems : state.ownedOutfits
      );

      const results: Array<{
        id: string;
        name: string;
        emoji: string;
        rarity: 'N' | 'R' | 'SR' | 'UR';
        isNew: boolean;
        bonusCoins?: number;
        bonusFoodEmoji?: string;
      }> = [];
      let duplicateCoins = 0;
      const bonusFoods: Record<string, number> = {};
      const dupCoinByRarity: Record<'N' | 'R' | 'SR' | 'UR', number> = {
        N: 100,
        R: 200,
        SR: 350,
        UR: 500,
      };
      const regularFoods = FOODS.filter((f) => f.price <= 400);

      for (let i = 0; i < count; i++) {
        const picked = rollGachaPool(pool);
        const isNew = !ownedSet.has(picked.id);
        ownedSet.add(picked.id);
        if (!isNew) {
          const refund = dupCoinByRarity[picked.rarity];
          duplicateCoins += refund;
          const randFood =
            picked.rarity === 'UR'
              ? FOODS[FOODS.length - 1]
              : regularFoods[Math.floor(Math.random() * regularFoods.length)];
          bonusFoods[randFood.id] = (bonusFoods[randFood.id] || 0) + 1;
          results.push({
            id: picked.id,
            name: picked.name,
            emoji: picked.emoji,
            rarity: picked.rarity,
            isNew: false,
            bonusCoins: refund,
            bonusFoodEmoji: randFood.emoji,
          });
        } else {
          results.push({
            id: picked.id,
            name: picked.name,
            emoji: picked.emoji,
            rarity: picked.rarity,
            isNew: true,
          });
        }
      }

      setState((prev) => {
        const nextFoods = { ...prev.foods };
        for (const [fid, qty] of Object.entries(bonusFoods)) {
          nextFoods[fid] = (nextFoods[fid] || 0) + qty;
        }
        return {
          ...prev,
          coins: prev.coins - (useTicket ? 0 : coinCost) + duplicateCoins,
          gachaTickets: prev.gachaTickets - (useTicket ? count : 0),
          dailyCoinGachaDate: useTicket ? prev.dailyCoinGachaDate : todayKey,
          dailyCoinGachaPulls: useTicket ? prev.dailyCoinGachaPulls : usedToday + count,
          ownedHouseItems:
            poolType === 'house' ? Array.from(ownedSet) : prev.ownedHouseItems,
          ownedOutfits:
            poolType === 'outfit' ? Array.from(ownedSet) : prev.ownedOutfits,
          foods: nextFoods,
        };
      });

      const hasRare = results.some((r) => r.rarity === 'UR' || r.rarity === 'SR');
      playSfx(hasRare ? 'harvestPremium' : 'harvest');
      return results;
    },
    [
      mascotProgress.level,
      state.coins,
      state.dailyCoinGachaDate,
      state.dailyCoinGachaPulls,
      state.gachaTickets,
      state.ownedHouseItems,
      state.ownedOutfits,
      showToast,
      todayKey,
    ]
  );

  const setRoomWallpaper = useCallback((wallpaperId: string) => {
    playSfx('tap');
    setState((prev) => ({
      ...prev,
      roomConfig: { ...prev.roomConfig, wallpaperId },
    }));
  }, []);

  const setRoomFloor = useCallback((floorId: string) => {
    playSfx('tap');
    setState((prev) => ({
      ...prev,
      roomConfig: { ...prev.roomConfig, floorId },
    }));
  }, []);

  const setRoomFurniture = useCallback((slotIndex: number, furnitureId: string | null) => {
    playSfx('tap');
    setState((prev) => {
      const nextSlots = [...prev.roomConfig.slots];
      nextSlots[slotIndex] = furnitureId;
      return {
        ...prev,
        roomConfig: { ...prev.roomConfig, slots: nextSlots },
      };
    });
  }, []);

  const upgradeRoom = useCallback(() => {
    const nextTier = ROOM_UPGRADE_TIERS.find((t) => t.level === state.roomLevel + 1);
    if (!nextTier) return;
    if (mascotProgress.level < nextTier.minPinomaruLevel) {
      playSfx('error');
      showToast(`ピノまる Lv.${nextTier.minPinomaruLevel} で増築できるようになります！`);
      return;
    }
    if (state.coins < nextTier.cost) {
      playSfx('error');
      showToast(`コインが足りません（必要: ${nextTier.cost.toLocaleString()} G）`);
      return;
    }
    playSfx('levelUp');
    setState((prev) => ({
      ...prev,
      coins: prev.coins - nextTier.cost,
      roomLevel: nextTier.level,
    }));
    showToast(`🏡 お部屋を「${nextTier.name}」（家具${nextTier.slots}枠）に増築しました！`);
  }, [mascotProgress.level, state.coins, state.roomLevel, showToast]);

  const setPinomaruOutfitSlot = useCallback(
    (slot: 'hat' | 'face' | 'body', itemId: string | null) => {
      playSfx('tap');
      setState((prev) => ({
        ...prev,
        pinomaruOutfit: {
          ...prev.pinomaruOutfit,
          [slot === 'hat' ? 'hatId' : slot === 'face' ? 'faceId' : 'bodyId']: itemId,
        },
      }));
    },
    []
  );

  const todayLog = state.dailyLogs[todayKey] || {
    date: todayKey,
    keystrokes: 0,
    pointsEarned: 0,
    bestExpressiveness: 0,
  };

  return {
    state,
    timePower,
    todayKey,
    todayLog,
    boomingCrops,
    farmHealth,
    expressiveness,
    damperPressed,
    isSpamming,
    lastNoteInfo,
    particles,
    toast,
    bleConnected,
    bleConnecting,
    bleDeviceName,
    bleError,
    bleProgress,
    midiPacketCount,
    nextPlotPrice,
    debugMinutes,
    setDebugMinutes,
    connectBluetooth,
    connectViaWebMidi,
    connectViaWsBridge,
    disconnectBluetooth,
    micConnected,
    micLevel,
    micSensitivity,
    micError,
    connectAcousticMic,
    disconnectAcousticMic,
    updateMicSensitivity,
    plantSeed,
    harvestPlot,
    clearWitheredPlot,
    applyNutritionDrink,
    sellBasketItem,
    sellAllBasket,
    buySeed,
    expandPlot,
    buyProtection,
    buyNutritionDrink,
    resetGameData,
    simulateNote,
    simulateChord,
    simulateDamper,
    simulateHundredKeystrokes,
    advance24Hours,
    isRecording,
    recordingElapsedMs,
    recordingNoteCount,
    playingRecordingId,
    playbackProgress,
    playbackTone,
    setPlaybackTone,
    recordingOutputTarget,
    setRecordingOutputTarget,
    startRecording,
    stopRecording,
    playRecording,
    stopPlayback,
    deleteRecording,
    renameRecording,
    metronomeRunning,
    metronomeBpm,
    metronomeBeats,
    metronomeSubdivision,
    metronomeCurrentBeat,
    lastRhythmHit,
    rhythmCombo,
    liveRhythmCount,
    lastMetronomeResult,
    updateMetronomeBpm,
    updateMetronomeBeats,
    setMetronomeSubdivision,
    startMetronome,
    stopMetronome,
    dismissMetronomeResult,
    mascotProgress,
    mascotReacting,
    worldBonuses,
    addDebugMascotExp,
    addDebugCoins,
    travelToDestination,
    subscribeNoteOn,
    recordBounceHighScore,
    recordCoinJumpHighScore,
    recordMarioStageClear,
    playingPinomaruStage,
    pinomaruSongLoading,
    pinomaruSongProgress,
    playPinomaruSong,
    stopPinomaruSong,
    sendBleMidi,
    hatchEgg,
    unlockEggSlot,
    toggleRoomSpirit,
    renameSpirit,
    feedResident,
    buyFood,
    buySelectShopItem,
    pullGacha,
    setRoomWallpaper,
    setRoomFloor,
    setRoomFurniture,
    upgradeRoom,
    setPinomaruOutfitSlot,
    hostParty,
    buyEggWarmer,
    buyShinyPowder,
    applyDopagakiHeistReset,
  };
}
