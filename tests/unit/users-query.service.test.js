import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeRedis } from '../helpers/fake-redis.js';
import { UserCache } from '../../src/cache/user-cache.js';
import { UsersQueryService } from '../../src/cqrs/users-query.service.js';

describe('UsersQueryService list cache', () => {
  let cache;
  let usersService;
  let queryService;

  beforeEach(() => {
    cache = new UserCache(new FakeRedis());
    usersService = {
      list: vi.fn().mockResolvedValue({
        data: [{ id: 'u1', firstName: 'Sita' }],
        meta: { total: 1 },
      }),
    };

    queryService = new UsersQueryService({}, cache, usersService);
  });

  it('loads the list once and serves the next request from cache', async () => {
    const query = { page: 1, limit: 10 };

    const firstResult = await queryService.list(query);
    const secondResult = await queryService.list(query);

    expect(firstResult).toEqual(secondResult);
    expect(usersService.list).toHaveBeenCalledTimes(1);
  });

  it('uses separate cache entries for different queries', async () => {
    await queryService.list({ page: 1 });
    await queryService.list({ page: 2 });

    expect(usersService.list).toHaveBeenCalledTimes(2);
  });
});
