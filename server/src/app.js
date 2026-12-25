import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

// Half of an emoji is not a character: the database and the password check can't take it.
const wholeCharacters = (_key, value) => (typeof value === 'string' ? value.toWellFormed() : value);

export function createApp() {
  const app = express();
  // Visitors come through Vercel and then Render, and each adds an address to X-Forwarded-For.
  // The first one is the visitor. (Trusting one hop gave everyone the address of a proxy, so
  // all visitors shared one login limit.) Someone who skips Vercel can make that address up:
  // that's why logins are also counted per account in rateLimit.js. Only used for limits and logs.
  app.set('trust proxy', () => true);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'img-src': ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
          'connect-src': ["'self'", 'wss:', 'ws:'],
        },
      },
    }),
  );
  if (!env.isTest)
    app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === '/api/v1/health' } }));
  app.use(express.json({ limit: '100kb', reviver: wholeCharacters }));
  app.use(cookieParser());

  // Answers are personal: no browser or proxy may keep them. (Photos set their own rule.)
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use('/api/v1', apiRoutes);
  app.use('/api', notFoundHandler);

  // Production: serve the React build from the same origin as the API.
  if (fs.existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST, { index: false, maxAge: '1y', immutable: true }));
    app.get('*', (_req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
