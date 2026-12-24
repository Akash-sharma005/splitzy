import { parse } from 'cookie';
import { ACCESS_COOKIE } from '../lib/tokens.js';
import { readAccessToken } from '../modules/auth/session.model.js';

/** Socket.io middleware: reads the same httpOnly access cookie as the REST API. */
export async function socketAuth(socket, next) {
  try {
    const cookies = parse(socket.handshake.headers.cookie || '');
    const login = await readAccessToken(cookies[ACCESS_COOKIE]);
    if (!login) return next(new Error('UNAUTHORIZED'));
    Object.assign(socket.data, login);
    return next();
  } catch (err) {
    return next(err);
  }
}
