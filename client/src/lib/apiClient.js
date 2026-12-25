import axios from 'axios';

// Cookies carry the tokens (httpOnly). Nothing auth-related ever goes in localStorage.
// The server can need up to a minute to wake up. After that, say so instead of waiting forever.
const client = axios.create({ baseURL: '/api/v1', withCredentials: true, timeout: 75_000 });

export class ApiError extends Error {
  constructor({ status, code, message, details, timedOut = false }) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.timedOut = timedOut; // waited the full time above without an answer
  }
}

// Single-flight refresh: if 5 requests hit 401 at once, only one /auth/refresh call is made.
let refreshing = null;

/**
 * One tab at a time. Each refresh swaps the login cookie for a new one, and the server ends the
 * login when it sees an old one again. Two open tabs asking together did exactly that.
 */
const oneTabAtATime = (work) =>
  globalThis.navigator?.locks ? navigator.locks.request('splitzy:refresh', work) : work();

/** Gets a fresh access cookie. Shared by API retries and the socket (one call at a time). */
export function refreshSession() {
  refreshing ??= oneTabAtATime(() => client.post('/auth/refresh')).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

const NO_RETRY = [
  '/auth/refresh',
  '/auth/login',
  '/auth/signup',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
];

client.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const canRetry =
      original && !original._retried && !NO_RETRY.some((u) => original.url?.startsWith(u));

    if (status === 401 && canRetry) {
      original._retried = true;
      try {
        await refreshSession();
        return client(original);
      } catch (problem) {
        // 401: they must log in again. Anything else (no internet, a busy server) must not look
        // like that: they are still logged in.
        if (problem.status !== 401) throw problem;
      }
    }

    const body = error.response?.data?.error;
    return Promise.reject(
      new ApiError({
        status: status ?? 0,
        code: body?.code ?? (status ? 'HTTP_ERROR' : 'NETWORK_ERROR'),
        message: body?.message ?? 'Could not reach the server',
        details: body?.details,
        timedOut: error.code === 'ECONNABORTED',
      }),
    );
  },
);

/** Unwraps { success, data } so callers get `data` directly. */
const unwrap = (res) => res.data?.data;

export const api = {
  get: (url, params) => client.get(url, { params }).then(unwrap),
  post: (url, body, config) => client.post(url, body, config).then(unwrap),
  put: (url, body) => client.put(url, body).then(unwrap),
  patch: (url, body) => client.patch(url, body).then(unwrap),
  delete: (url) => client.delete(url).then(unwrap),
  /** For list endpoints that also return `meta` (pagination). */
  getPage: (url, params) => client.get(url, { params }).then((res) => res.data),
};
