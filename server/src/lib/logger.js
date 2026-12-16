import pino from 'pino';

const nodeEnv = process.env.NODE_ENV || 'development';

export const logger = pino({
  level: process.env.LOG_LEVEL || (nodeEnv === 'test' ? 'silent' : 'info'),
  redact: ['req.headers.cookie', 'req.headers["x-job-secret"]', '*.password', '*.passwordHash'],
  transport:
    nodeEnv === 'development' ? { target: 'pino-pretty', options: { colorize: true } } : undefined,
});
