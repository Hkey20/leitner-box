import { useEffect, useRef, useState } from 'react';

interface UseCardTimerOptions {
  enabled: boolean;
  cardKey: string;
  durationMs: number;
  onTimeout: () => void;
}

export function useCardTimer({
  enabled,
  cardKey,
  durationMs,
  onTimeout,
}: UseCardTimerOptions): number {
  const [remainingMs, setRemainingMs] = useState<number>(durationMs);
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  useEffect(() => {
    if (!enabled) {
      setRemainingMs(durationMs);
      return;
    }

    const deadline = Date.now() + durationMs;
    let hasFired = false;
    setRemainingMs(durationMs);

    const checkRemaining = () => {
      if (hasFired) {
        return;
      }
      const left = Math.max(0, deadline - Date.now());
      setRemainingMs(left);
      if (left === 0) {
        hasFired = true;
        window.clearInterval(intervalId);
        document.removeEventListener('visibilitychange', handleVisibility);
        window.removeEventListener('focus', handleVisibility);
        onTimeoutRef.current();
      }
    };

    const handleVisibility = () => {
      if (!document.hidden) {
        checkRemaining();
      }
    };

    const intervalId = window.setInterval(checkRemaining, 100);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleVisibility);
    };
  }, [enabled, cardKey, durationMs]);

  return remainingMs;
}
