import { useEffect } from 'react';

interface WakeLockSentinelLike {
  release(): Promise<void>;
}

interface WakeLockLike {
  request(type: 'screen'): Promise<WakeLockSentinelLike>;
}

export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined') return;
    const nav = navigator as Navigator & { wakeLock?: WakeLockLike };
    const wakeLock = nav.wakeLock;
    if (!wakeLock) return;

    let sentinel: WakeLockSentinelLike | null = null;
    let disposed = false;

    const acquire = async () => {
      if (disposed || document.visibilityState !== 'visible') return;
      try {
        sentinel = await wakeLock.request('screen');
        if (disposed) {
          void sentinel?.release();
          sentinel = null;
        }
      } catch {
        /* screen may dim; timers continue based on wall-clock time */
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void acquire();
      }
    };

    void acquire();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      try {
        void sentinel?.release();
      } catch {
        /* nothing to release */
      }
    };
  }, [active]);
}
