import { parse } from 'cookie';
import { ACCESS_COOKIE, verifyAccessToken } from '../lib/tokens.js';

/** Socket.io middleware: reads the same httpOnly access cookie as the REST API. */
export function socketAuth(socket, next) {
  try {
    const cookies = parse(socket.handshake.headers.cookie || '');
    const payload = verifyAccessToken(cookies[ACCESS_COOKIE]);
    socket.data.userId = payload.sub;
    next();
  } catch {
    next(new Error('UNAUTHORIZED'));
  }
}
