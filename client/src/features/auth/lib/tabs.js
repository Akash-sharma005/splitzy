// All tabs share one login cookie. When someone logs in or out in one tab, a tab that still shows
// another person loads again, so nobody adds an expense in the wrong name.
const channel = globalThis.BroadcastChannel && new BroadcastChannel('splitzy:login');
channel?.unref?.(); // in tests: don't keep the program open

/** `userId` is who is logged in now, or null. */
export const tellOtherTabs = (userId) => channel?.postMessage({ userId });

/** Calls `onChange(userId)` when another tab logged in or out. Returns an unsubscribe function. */
export function onOtherTab(onChange) {
  const listen = ({ data }) => onChange(data.userId);
  channel?.addEventListener('message', listen);
  return () => channel?.removeEventListener('message', listen);
}
