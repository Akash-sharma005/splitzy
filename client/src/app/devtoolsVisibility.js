import { createContext, useContext, useEffect } from 'react';

// Lets a page hide the dev-only TanStack Query button (the homepage does).
export const HideDevtoolsContext = createContext(() => {});

/** Call in a page to hide the TanStack Query debug button while that page is open. */
export function useHideDevtools() {
  const setHidden = useContext(HideDevtoolsContext);
  useEffect(() => {
    setHidden(true);
    return () => setHidden(false);
  }, [setHidden]);
}
