import { CSSProperties, useEffect, useState } from 'react';

/**
 * Forces a full-screen landscape presentation for wide 2-octave keyboard games:
 * 1. Attempts Screen Orientation API lock('landscape') when supported.
 * 2. Automatically rotates the container 90deg via CSS whenever the viewport is portrait,
 *    using exact integer pixel dimensions so Chrome's compositor stays razor-sharp (no subpixel blur).
 */
export function useForcedLandscape(): {
  isPortrait: boolean;
  shellStyle: CSSProperties;
} {
  const [dims, setDims] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined'
      ? { w: Math.round(window.innerWidth), h: Math.round(window.innerHeight) }
      : { w: 800, h: 400 }
  );

  useEffect(() => {
    const update = () => {
      setDims({ w: Math.round(window.innerWidth), h: Math.round(window.innerHeight) });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);

    const orientation = (screen as Screen & {
      orientation?: { lock?: (mode: string) => Promise<void>; unlock?: () => void };
    }).orientation;
    if (orientation?.lock) {
      orientation.lock('landscape').catch(() => {
        // Ignore when browser requires fullscreen gesture; CSS rotation handles it cleanly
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

  const isPortrait = dims.h > dims.w;

  // Use exact integer pixel top/left + rotate(90deg) from top-left (no -50% subpixel blur)
  const shellStyle: CSSProperties = isPortrait
    ? {
        position: 'fixed',
        top: 0,
        left: `${dims.w}px`,
        width: `${dims.h}px`,
        height: `${dims.w}px`,
        transform: 'rotate(90deg)',
        transformOrigin: 'top left',
      }
    : {
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
      };

  return { isPortrait, shellStyle };
}
