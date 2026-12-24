import { useSyncExternalStore } from 'react';

const listen = (onChange) => {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
};

/** False while this phone or computer has no network at all. */
export const useOnline = () => useSyncExternalStore(listen, () => navigator.onLine);
