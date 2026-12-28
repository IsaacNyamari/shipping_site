import { mkdir } from 'node:fs/promises';
import { createApp } from './app';
import { env } from './env';
import { logger } from './lib/logger';
import { prisma } from './lib/prisma';

async function main() {
  await mkdir(env.uploadDir, { recursive: true });
  const vite = env.isProd
    ? null
    : await (await import('vite')).createServer({ root: env.webRoot, configLoader: 'runner', server: { middlewareMode: true }, appType: 'custom' });
  const server = createApp(vite).listen(env.PORT, () => logger.info(`Listening on ${env.SITE_URL} (port ${env.PORT})`));

  const shutdown = () => {
    server.close(() => void prisma.$disconnect().then(() => process.exit(0)));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err: unknown) => {
  logger.fatal({ err }, 'Server failed to start');
  process.exit(1);
});
