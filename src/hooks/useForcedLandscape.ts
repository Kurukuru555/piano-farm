import { CSSProperties, useEffect, useState } from 'react';

/**
 * Forces a full-screen landscape presentation for wide 2-octave keyboard games:
 * 1. Attempts Screen Orientation API lock('landscape') when supported.
 * 2. Automatically rotates the container 90deg via CSS whenever the viewport is portrait,
 *    so it works immediately even if the user's phone has auto-rotate locked OFF.
 */
export function useForcedLandscape(): {
  isPortrait: boolean;
  shellStyle: CSSProperties;
} {
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );

  useEffect(() => {
    const update = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);

    // Best-effort OS orientation lock (works in fullscreen / installed PWAs on Android)
    const orientation = (screen as Screen & {
      orientation?: { lock?: (mode: string) => Promise<void>; unlock?: () => void };
    }).orientation;
    if (orientation?.lock) {
      orientation.lock('landscape').catch(() => {
        // Ignore when browser requires fullscreen gesture; CSS rotation fallback handles it seamlessly
      });
    }

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      try {
        orientation?.unlock?.();
      } catch {
        // ignore
      }
    };
  }, []);

  const shellStyle: CSSProperties = isPortrait
    ? {
        position: 'fixed',
        top: '50%',
        left: '50%',
        width: '100dvh',
        height: '100vw',
        transform: 'translate(-50%, -50%) rotate(90deg)',
        transformOrigin: 'center center',
      }
    : {
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
      };

  return { isPortrait, shellStyle };
}
