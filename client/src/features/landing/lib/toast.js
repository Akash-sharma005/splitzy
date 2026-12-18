import { createContext, useContext } from 'react';

export const ToastContext = createContext(() => {});

/** Returns show(message): pops the homepage toast for a few seconds. */
export const useToast = () => useContext(ToastContext);
