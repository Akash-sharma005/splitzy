import bcrypt from 'bcryptjs';
import { ApiError } from './ApiError.js';

const ROUNDS = 12;
const MAX_WAITING = 20;

// Checking a password is heavy work on purpose, and the server does it on the same thread as
// everything else. One at a time, so 40 logins at once don't make the app stand still for people
// who are already in. It takes no longer: there is only one thread to share.
let last = Promise.resolve();
let waiting = 0;

function inTurn(work) {
  if (waiting >= MAX_WAITING) {
    throw new ApiError(
      503,
      'BUSY',
      'Splitzy is very busy right now. Please try again in a minute.',
    );
  }
  waiting += 1;
  const mine = last.then(work).finally(() => {
    waiting -= 1;
  });
  last = mine.catch(() => {}); // one that fails must not stop the next
  return mine;
}

export const hashPassword = async (password) => inTurn(() => bcrypt.hash(password, ROUNDS));
export const checkPassword = async (password, hash) => inTurn(() => bcrypt.compare(password, hash));

/** Checked when there is no account, so the time it takes doesn't give that away. */
export const NOBODYS_HASH = bcrypt.hashSync('nobody has this password', ROUNDS);
