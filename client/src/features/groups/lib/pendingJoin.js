// Someone without an account taps "Join", signs up, and comes back to the invite page. This
// remembers the tap for that tab, so they don't have to press Join a second time. It is not
// in the address on purpose: a shared link must never join people by itself.
const KEY = 'splitzy:join';

export function rememberJoin(token) {
  try {
    sessionStorage.setItem(KEY, token);
  } catch {
    // Storage blocked: they press Join once more after signing up.
  }
}

/** True once if Join was tapped for this link before logging in. */
export function takePendingJoin(token) {
  try {
    const pending = sessionStorage.getItem(KEY) === token;
    sessionStorage.removeItem(KEY);
    return pending;
  } catch {
    return false;
  }
}
