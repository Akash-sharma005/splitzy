import { qk } from '../../../lib/queryKeys.js';

/**
 * The login and signup forms are on screen before we know who is here, because the server can
 * need a minute to wake up. Sending a form waits for that check. An old login that is refused
 * clears the login cookies, and that must not happen just after a new login has set them.
 * Gives the person who is logged in already, if any. Never fails: the form's own call says it.
 */
export async function firstCheck(qc) {
  if (qc.getQueryState(qk.me)?.fetchStatus === 'fetching')
    await qc.fetchQuery({ queryKey: qk.me }).catch(() => null); // joins the call that is running
  return qc.getQueryData(qk.me) ?? null;
}
