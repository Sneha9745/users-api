import { createApp } from './app.js';
import { config } from './config/env.js';
import { createContainer } from './container.js';
import { bootstrapAdmin } from './data/bootstrap-admin.js';
import { pingRedis } from './redis.js';

const container = createContainer();

if (!container.prisma) {
  throw new Error('Prisma client was not created');
}

await container.prisma.$connect();
console.log('Database connected through Prisma');

await pingRedis(container.redis);
console.log('Redis connected:', 'PONG');

await bootstrapAdmin(container.usersService, config.admin);

const app = createApp(container);

const server = app.listen(config.port, config.host, () => {
  console.log(`👤 Users API on http://${config.host}:${config.port} (${config.env}, pid ${process.pid})`);
  if (!container.githubClient.isConfigured) {
    console.log('ℹ️  GitHub login disabled (GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET not set)');
  }
});

function shutdown(signal) {
  console.log(`${signal} received — shutting down`);

  server.close(async () => {
    try {
      await container.prisma.$disconnect();
      console.log('Prisma disconnected');
      await container.redis.quit();
      console.log('Redis connection closed');
      process.exit(0);
    } catch (error) {
      console.error('Error during shutdown:', error);
      process.exit(1);
    }
  });

  server.closeIdleConnections();
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
