import { describe, expect, test, vi } from 'vitest';
import { keepSocketAuthed } from './socket.js';

function fakeSocket() {
  const handlers = {};
  return {
    handlers,
    on: (e, fn) => (handlers[e] = fn),
    off: (e) => delete handlers[e],
    connect: vi.fn(),
  };
}

describe('keepSocketAuthed', () => {
  test('refreshes once and reconnects when the cookie expired', async () => {
    const s = fakeSocket();
    const refresh = vi.fn().mockResolvedValue();
    keepSocketAuthed(s, refresh);
    await s.handlers.connect_error(new Error('UNAUTHORIZED'));
    await s.handlers.connect_error(new Error('UNAUTHORIZED'));
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(s.connect).toHaveBeenCalledTimes(1);
  });

  test('tries again after a successful connect', async () => {
    const s = fakeSocket();
    const refresh = vi.fn().mockResolvedValue();
    keepSocketAuthed(s, refresh);
    await s.handlers.connect_error(new Error('UNAUTHORIZED'));
    s.handlers.connect();
    await s.handlers.connect_error(new Error('UNAUTHORIZED'));
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  test('ignores other errors and stays down if refresh fails', async () => {
    const s = fakeSocket();
    const refresh = vi.fn().mockRejectedValue(new Error('401'));
    keepSocketAuthed(s, refresh);
    await s.handlers.connect_error(new Error('xhr poll error'));
    expect(refresh).not.toHaveBeenCalled();
    await s.handlers.connect_error(new Error('UNAUTHORIZED'));
    expect(s.connect).not.toHaveBeenCalled();
  });

  test('unsubscribe removes the listeners', () => {
    const s = fakeSocket();
    const off = keepSocketAuthed(s, vi.fn());
    off();
    expect(s.handlers).toEqual({});
  });
});
