import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeRedis } from '../helpers/fake-redis.js';
import { UserCache } from '../../src/cache/user-cache.js';
import { UsersCommandService } from '../../src/cqrs/users-command.service.js';

describe('UsersCommandService list cache invalidation', () => {
  let cache;
  let usersService;
  let eventStore;
  let commandService;

  beforeEach(() => {
    cache = new UserCache(new FakeRedis());

    usersService = {
      create: vi.fn().mockResolvedValue({ id: 'u1', role: 'user' }),
      update: vi.fn().mockResolvedValue({ id: 'u1', role: 'user' }),
      changeRole: vi.fn().mockResolvedValue({ id: 'u1', role: 'admin' }),
      remove: vi.fn().mockResolvedValue(undefined),
    };

    eventStore = {
      append: vi.fn().mockResolvedValue({ id: 'event1' }),
    };

    commandService = new UsersCommandService(
      usersService,
      eventStore,
      cache,
    );
  });

  async function seedCaches() {
    await cache.set({ id: 'u1', firstName: 'Sita' });
    await cache.setList({ page: 1 }, { data: [{ id: 'u1' }] });
  }

  async function expectCachesInvalidated() {
    expect(await cache.get('u1')).toBeNull();
    expect(await cache.getList({ page: 1 })).toBeNull();
  }

  it('invalidates user and list caches after create', async () => {
    await seedCaches();

    await commandService.create({ firstName: 'Sita' });

    await expectCachesInvalidated();
  });

  it('invalidates user and list caches after update', async () => {
    await seedCaches();

    await commandService.update('u1', { firstName: 'Gita' });

    await expectCachesInvalidated();
  });

  it('invalidates user and list caches after role change', async () => {
    await seedCaches();

    await commandService.changeRole('u1', 'admin');

    await expectCachesInvalidated();
  });

  it('invalidates user and list caches after delete', async () => {
    await seedCaches();

    await commandService.remove('u1');

    await expectCachesInvalidated();
  });
});
