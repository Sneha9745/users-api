import { randomUUID } from 'node:crypto';

const TOKEN_PREFIX = 'refresh:token:';
const ID_PREFIX = 'refresh:id:';
const FAMILY_PREFIX = 'refresh:family:';
const USER_PREFIX = 'refresh:user:';

export class RefreshTokensRepository {
  constructor(redis) {
    if (!redis) throw new Error('Redis client is required');
    this.redis = redis;
  }

  async create(data) {
    const now = new Date().toISOString();
    const row = {
      id: randomUUID(),
      ...data,
      createdAt: now,
      updatedAt: now,
    };

    const ttlSeconds = Math.ceil(
      (new Date(row.expiresAt).getTime() - Date.now()) / 1000,
    );

    if (ttlSeconds <= 0) {
      throw new Error('Refresh token expiry must be in the future');
    }

    const pipeline = this.redis.pipeline();
    pipeline.set(`${TOKEN_PREFIX}${row.tokenHash}`, JSON.stringify(row), 'EX', ttlSeconds);
    pipeline.set(`${ID_PREFIX}${row.id}`, row.tokenHash, 'EX', ttlSeconds);
    pipeline.sadd(`${FAMILY_PREFIX}${row.familyId}`, row.tokenHash);
    pipeline.sadd(`${USER_PREFIX}${row.userId}`, row.tokenHash);
    pipeline.expire(`${FAMILY_PREFIX}${row.familyId}`, ttlSeconds);
    pipeline.expire(`${USER_PREFIX}${row.userId}`, ttlSeconds);

    await pipeline.exec();
    return structuredClone(row);
  }

  async findByHash(tokenHash) {
    const value = await this.redis.get(`${TOKEN_PREFIX}${tokenHash}`);
    return value ? JSON.parse(value) : null;
  }

  async findById(id) {
    const tokenHash = await this.redis.get(`${ID_PREFIX}${id}`);
    return tokenHash ? this.findByHash(tokenHash) : null;
  }

  async findAll() {
    const keys = await this.redis.keys(`${TOKEN_PREFIX}*`);
    if (!keys.length) return [];
    const values = await this.redis.mget(...keys);
    return values.filter(Boolean).map((value) => JSON.parse(value));
  }

  async update(id, changes) {
    const existing = await this.findById(id);
    if (!existing) return null;

    const row = {
      ...existing,
      ...changes,
      id,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };

    const tokenKey = `${TOKEN_PREFIX}${row.tokenHash}`;
    const ttl = await this.redis.ttl(tokenKey);
    if (ttl <= 0) return null;

    await this.redis.set(tokenKey, JSON.stringify(row), 'EX', ttl);
    return structuredClone(row);
  }

  async revokeWhere(predicate) {
    const rows = await this.findAll();
    const now = new Date().toISOString();

    for (const row of rows) {
      if (!row.revokedAt && predicate(row)) {
        await this.update(row.id, { revokedAt: now });
      }
    }
  }

  revokeFamily(familyId) {
    return this.revokeWhere((row) => row.familyId === familyId);
  }

  revokeAllForUser(userId) {
    return this.revokeWhere((row) => row.userId === userId);
  }
}
