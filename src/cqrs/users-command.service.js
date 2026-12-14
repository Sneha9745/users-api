export class UsersCommandService {
  constructor(usersService, eventStore, userCache) {
    this.usersService = usersService;
    this.eventStore = eventStore;
    this.cache = userCache;
  }

  async invalidateCaches(id) {
    await this.cache.invalidate(id);
    await this.cache.invalidateLists();
  }

  async create(data, options) {
    const user = await this.usersService.create(data, options);

    await this.eventStore.append({
      type: 'UserCreated',
      aggregateId: user.id,
      payload: { role: user.role },
    });

    await this.invalidateCaches(user.id);
    return user;
  }

  async update(id, changes) {
    const user = await this.usersService.update(id, changes);

    await this.eventStore.append({
      type: 'UserUpdated',
      aggregateId: id,
      payload: { changes: Object.keys(changes) },
    });

    await this.invalidateCaches(id);
    return user;
  }

  async changeRole(id, role) {
    const user = await this.usersService.changeRole(id, role);

    await this.eventStore.append({
      type: 'UserRoleChanged',
      aggregateId: id,
      payload: { role },
    });

    await this.invalidateCaches(id);
    return user;
  }

  async remove(id) {
    await this.usersService.remove(id);

    await this.eventStore.append({
      type: 'UserDeleted',
      aggregateId: id,
      payload: {},
    });

    await this.invalidateCaches(id);
  }
}
