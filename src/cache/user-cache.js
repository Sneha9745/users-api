import { createHash } from 'node:crypto';

export const userCacheKey = (id) => `cache:user:${id}`;

const sortObject = (value) => {
  if (Array.isArray(value)) return value.map(sortObject);

  if (value && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .reduce((result, key) => {
        result[key] = sortObject(value[key]);
        return result;
      }, {});
  }

  return value;
};

export const userListCacheKey = (query = {}) => {
  const normalizedQuery = JSON.stringify(sortObject(query));
  const hash = createHash('sha256')
    .update(normalizedQuery)
    .digest('hex');

  return `cache:users:list:${hash}`;
};

export class UserCache {
  constructor(
    redis,
    { ttlSeconds = 60, listTtlSeconds = 10 } = {},
  ) {
    if (!redis) throw new Error('Redis client is required');
    this.redis = redis;
    this.ttlSeconds = ttlSeconds;
    this.listTtlSeconds = listTtlSeconds;
  }

  async get(id) {
    const value = await this.redis.get(userCacheKey(id));
    if (!value) return null;

    try {
      return JSON.parse(value);
    } catch {
      await this.invalidate(id);
      return null;
    }
  }

  async set(user) {
    if (!user?.id) return;
    const { passwordHash, ...publicUser } = user;

    await this.redis.set(
      userCacheKey(user.id),
      JSON.stringify(publicUser),
      'EX',
      this.ttlSeconds,
    );
  }

  async invalidate(id) {
    await this.redis.del(userCacheKey(id));
  }

  async getList(query = {}) {
    const key = userListCacheKey(query);
    const value = await this.redis.get(key);

    if (!value) return null;

    try {
      return JSON.parse(value);
    } catch {
      await this.redis.del(key);
      return null;
    }
  }

  async setList(query = {}, result) {
    if (result === undefined) return;

    await this.redis.set(
      userListCacheKey(query),
      JSON.stringify(result),
      'EX',
      this.listTtlSeconds,
    );
  }

  async invalidateLists() {
    const keys = await this.redis.keys('cache:users:list:*');

    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }
}
