import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Keeps the device screen backlight ON while the app is visible using the Screen Wake Lock API.
 * Automatically re-acquires the lock when returning to the tab or after the first user gesture.
 */
export function useWakeLock(defaultEnabled = true) {
  const isSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  const [enabled, setEnabled] = useState(defaultEnabled);
  const [isActive, setIsActive] = useState(false);
  const sentinelRef = useRef<WakeLockSentinel | null>(null);

  const releaseLock = useCallback(async () => {
    const sentinel = sentinelRef.current;
    sentinelRef.current = null;
    setIsActive(false);
    if (sentinel && !sentinel.released) {
      try {
        await sentinel.release();
      } catch {
        // Ignore release errors
      }
    }
  }, []);

  const requestLock = useCallback(async () => {
    if (!isSupported || !enabled || document.visibilityState !== 'visible') return;
    if (sentinelRef.current && !sentinelRef.current.released) {
      setIsActive(true);
      return;
    }

    try {
      const sentinel = await navigator.wakeLock.request('screen');
      sentinelRef.current = sentinel;
      setIsActive(true);

      const handleRelease = () => {
        if (sentinelRef.current === sentinel) {
          sentinelRef.current = null;
          setIsActive(false);
        }
      };
      sentinel.addEventListener('release', handleRelease, { once: true });
    } catch {
      // May fail before first user gesture or on low-battery mode; retry on interaction
      setIsActive(false);
    }
  }, [enabled, isSupported]);

  useEffect(() => {
    if (!enabled) {
      void releaseLock();
      return;
    }

    void requestLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void requestLock();
      }
    };

    const handleUserGesture = () => {
      if (!sentinelRef.current || sentinelRef.current.released) {
        void requestLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pointerdown', handleUserGesture, { passive: true });
    window.addEventListener('keydown', handleUserGesture, { passive: true });

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pointerdown', handleUserGesture);
      window.removeEventListener('keydown', handleUserGesture);
      void releaseLock();
    };
  }, [enabled, requestLock, releaseLock]);

  const toggle = useCallback(() => {
    setEnabled((prev) => !prev);
  }, []);

  return {
    isSupported,
    enabled,
    isActive,
    setEnabled,
    toggle,
  };
}
