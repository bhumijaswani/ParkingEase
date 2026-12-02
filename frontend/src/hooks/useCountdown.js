// src/hooks/useCountdown.js
import { useEffect, useState } from 'react';

// seconds left until `target` (a date string); 0 when there is no target or it has passed
export default function useCountdown(target) {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!target) {
      setSecondsLeft(0);
      return undefined;
    }
    const end = new Date(target).getTime();
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);

  return secondsLeft;
}