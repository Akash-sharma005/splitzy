import { createContext, useContext } from 'react';

/**
 * Little celebrations the auth frame can play for its forms:
 * - celebrate('login' | 'signup') → Promise that resolves when it is time to move on
 * - shake() → a gentle shake of the card (wrong password)
 * Outside AuthLayout these do nothing, so the forms still work on their own.
 */
export const AuthFxContext = createContext({
  celebrate: () => Promise.resolve(),
  shake: () => {},
});

export const useAuthFx = () => useContext(AuthFxContext);

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
