import { useEffect, useState } from 'react';

/** True once `waiting` has lasted 5 seconds: the server is probably still waking up. */
export function useSlow(waiting = true) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [waiting]);
  return slow;
}
