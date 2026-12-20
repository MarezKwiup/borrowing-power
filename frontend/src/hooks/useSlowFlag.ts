import { useEffect, useState } from 'react';

/** True once `active` has been true for longer than `delayMs`, e.g. to explain a cold start. */
export function useSlowFlag(active: boolean, delayMs = 4000) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setSlow(true), delayMs);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [active, delayMs]);

  return active && slow;
}