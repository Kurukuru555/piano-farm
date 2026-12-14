import { SplendidGrandPiano } from 'smplr';

let sharedCtx: AudioContext | null = null;
let pianoInstance: SplendidGrandPiano | null = null;
let loadPromise: Promise<SplendidGrandPiano | null> | null = null;
let pianoReady = false;

export function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    sharedCtx = new Ctx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

/**
 * Loads the real Salamander Grand Piano samples (SplendidGrandPiano) once and caches them.
 * Resolves to null cleanly if offline or if loading fails, allowing synth fallback.
 */
export function ensureGrandPianoLoaded(timeoutMs = 5000): Promise<SplendidGrandPiano | null> {
  if (pianoReady && pianoInstance) {
    return Promise.resolve(pianoInstance);
  }

  const ctx = getSharedAudioContext();
  if (!ctx) return Promise.resolve(null);

  if (!loadPromise) {
    loadPromise = (async () => {
      try {
        const piano = new SplendidGrandPiano(ctx, {
          decayTime: 0.45,
        });
        await piano.load;
        pianoInstance = piano;
        pianoReady = true;
        return piano;
      } catch {
        loadPromise = null;
        return null;
      }
    })();
  }

  if (timeoutMs <= 0) return loadPromise;

  return Promise.race([
    loadPromise,
    new Promise<null>((resolve) => window.setTimeout(() => resolve(null), timeoutMs)),
  ]);
}

export function isGrandPianoReady(): boolean {
  return pianoReady && pianoInstance !== null;
}

/**
 * Returns the loaded SplendidGrandPiano synchronously if already ready,
 * otherwise starts loading it in the background and returns null.
 */
export function getReadyGrandPiano(): SplendidGrandPiano | null {
  if (pianoReady && pianoInstance) return pianoInstance;
  void ensureGrandPianoLoaded(0);
  return null;
}

export function stopGrandPiano(): void {
  if (pianoReady && pianoInstance) {
    try {
      pianoInstance.stop();
    } catch {
      // ignore
    }
  }
}
