import { beforeEach, describe, expect, it } from 'vitest';
import { FakeRedis } from '../helpers/fake-redis.js';
import { UserCache, userCacheKey, userListCacheKey } from '../../src/cache/user-cache.js';

describe('UserCache', () => {
  let redis;
  let cache;

  beforeEach(() => {
    redis = new FakeRedis();
    cache = new UserCache(redis, { ttlSeconds: 60 });
  });

  it('stores and retrieves a public user', async () => {
    const user = {
      id: 'u1',
      firstName: 'Sita',
      email: 'sita@example.com',
    };

    await cache.set(user);

    expect(await cache.get('u1')).toEqual(user);
  });

  it('never stores passwordHash in Redis', async () => {
    await cache.set({
      id: 'u1',
      firstName: 'Sita',
      passwordHash: 'secret-hash',
    });

    const stored = await redis.get(userCacheKey('u1'));

    expect(JSON.parse(stored)).toEqual({
      id: 'u1',
      firstName: 'Sita',
    });
    expect(stored).not.toContain('passwordHash');
    expect(stored).not.toContain('secret-hash');
  });

  it('sets the configured TTL', async () => {
    await cache.set({ id: 'u1', firstName: 'Sita' });

    expect(await redis.ttl(userCacheKey('u1'))).toBe(60);
  });

  it('removes invalid JSON from the cache', async () => {
    await redis.set(userCacheKey('u1'), '{invalid-json');

    expect(await cache.get('u1')).toBeNull();
    expect(await redis.get(userCacheKey('u1'))).toBeNull();
  });

  it('invalidates a user cache entry', async () => {
    await cache.set({ id: 'u1', firstName: 'Sita' });

    await cache.invalidate('u1');

    expect(await cache.get('u1')).toBeNull();
  });
});

describe('UserCache list caching', () => {
  let redis;
  let cache;

  beforeEach(() => {
    redis = new FakeRedis();
    cache = new UserCache(redis);
  });

  it('stores and retrieves a paginated user list', async () => {
    const query = { page: 1, limit: 10 };
    const result = {
      data: [{ id: 'u1', firstName: 'Sita' }],
      meta: { total: 1 },
    };

    await cache.setList(query, result);

    expect(await cache.getList(query)).toEqual(result);
  });

  it('uses a 10-second TTL for list cache entries', async () => {
    const query = { page: 1, limit: 10 };

    await cache.setList(query, { data: [] });

    const key = userListCacheKey(query);
    expect(await redis.ttl(key)).toBe(10);
  });

  it('creates different keys for different queries', () => {
    expect(userListCacheKey({ page: 1 }))
      .not.toBe(userListCacheKey({ page: 2 }));
  });

  it('creates the same key when query property order differs', () => {
    expect(userListCacheKey({ page: 1, limit: 10 }))
      .toBe(userListCacheKey({ limit: 10, page: 1 }));
  });

  it('invalidates all cached user lists', async () => {
    await cache.setList({ page: 1 }, { data: ['first'] });
    await cache.setList({ page: 2 }, { data: ['second'] });

    await cache.invalidateLists();

    expect(await cache.getList({ page: 1 })).toBeNull();
    expect(await cache.getList({ page: 2 })).toBeNull();
  });
});
