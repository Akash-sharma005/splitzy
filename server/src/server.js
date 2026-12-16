import http from 'node:http';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { logger } from './lib/logger.js';
import { initSocket } from './socket/index.js';

async function main() {
  await connectDB();

  const app = createApp();
  const server = http.createServer(app);
  const io = initSocket(server);

  server.listen(env.port, () => logger.info(`Splitzy listening on http://localhost:${env.port}`));

  const shutdown = async (signal) => {
    logger.info(`${signal} received, shutting down`);
    io.close();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err) => {
  logger.fatal({ err }, 'Failed to start');
  process.exit(1);
});
