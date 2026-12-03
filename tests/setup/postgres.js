import { Pool } from 'pg';
import { beforeAll, afterEach, afterAll } from 'vitest';
import { migrate } from '../../src/db/migrate.js';

export const testPool = new Pool({
  connectionString: process.env.TEST_DATABASE_URL,
});

export async function setupTestDatabase() {
  await testPool.query('DROP SCHEMA public CASCADE');
  await testPool.query('CREATE SCHEMA public');
  await migrate(testPool);
}

export async function cleanTestDatabase() {
  await testPool.query('TRUNCATE TABLE users CASCADE');
}

export async function closeTestDatabase() {
  await testPool.end();
}

beforeAll(setupTestDatabase);
afterEach(cleanTestDatabase);
afterAll(closeTestDatabase);
