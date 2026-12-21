import pino from 'pino';

const nodeEnv = process.env.NODE_ENV || 'development';

export const logger = pino({
  level: process.env.LOG_LEVEL || (nodeEnv === 'test' ? 'silent' : 'info'),
  // Login cookies and secrets must never reach the logs.
  redact: [
    'req.headers.cookie',
    'req.headers.authorization',
    'req.headers["x-job-secret"]',
    'res.headers["set-cookie"]',
    '*.password',
    '*.passwordHash',
  ],
  transport:
    nodeEnv === 'development' ? { target: 'pino-pretty', options: { colorize: true } } : undefined,
});
