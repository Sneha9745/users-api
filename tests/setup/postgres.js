import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { beforeAll, afterEach, afterAll } from 'vitest';
import { PrismaClient } from '@prisma/client';

if (existsSync('.env')) process.loadEnvFile('.env');

if (!process.env.TEST_DATABASE_URL) {
  throw new Error('TEST_DATABASE_URL is required for integration tests');
}

export const testPrisma = new PrismaClient({
  datasources: {
    db: { url: process.env.TEST_DATABASE_URL },
  },
});

async function migrateTestDatabase() {
  const cli = resolve('node_modules/prisma/build/index.js');
  const result = spawnSync(
    process.execPath,
    [cli, 'migrate', 'deploy'],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        DATABASE_URL: process.env.TEST_DATABASE_URL,
      },
    },
  );

  if (result.status !== 0) {
    throw new Error('Prisma migrations failed for TEST_DATABASE_URL');
  }
}

export async function setupTestDatabase() {
  await migrateTestDatabase();
  await testPrisma.$connect();
}

export async function cleanTestDatabase() {
  await testPrisma.auditEvent.deleteMany();
  await testPrisma.user.deleteMany();
}

export async function closeTestDatabase() {
  await testPrisma.$disconnect();
}

beforeAll(setupTestDatabase);
afterEach(cleanTestDatabase);
afterAll(closeTestDatabase);
