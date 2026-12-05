import { PrismaClient } from '@prisma/client';
import { config } from '../config/env.js';

export function createPrisma(url = config.databaseUrl) {
  if (!url) throw new Error('DATABASE_URL is required');
  return new PrismaClient({
    datasources: { db: { url } },
  });
}
