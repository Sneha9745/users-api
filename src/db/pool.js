import pg from 'pg';
import { config } from '../config/env.js';

const { Pool } = pg;

export function createPool(connectionString = config.databaseUrl) {
  return new Pool({
    connectionString,
    connectionTimeoutMillis: 5000,
  });
}
