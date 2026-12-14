import { notFound } from '../utils/http-error.js';
import { toPublicUser } from '../services/users.service.js';

export class UsersQueryService {
  constructor(usersRepository, userCache, usersService) {
    this.users = usersRepository;
    this.cache = userCache;
    this.usersService = usersService;
  }

  async getById(id) {
    const cached = await this.cache.get(id);

    if (cached) return { ...cached, _cache: 'HIT' };

    const user = await this.users.findById(id);
    if (!user) throw notFound(`User ${id} does not exist`);

    const publicUser = toPublicUser(user);
    await this.cache.set(publicUser);

    return { ...publicUser, _cache: 'MISS' };
  }

  async list(query = {}) {
    const cached = await this.cache.getList(query);

    if (cached) return cached;

    const result = await this.usersService.list(query);
    await this.cache.setList(query, result);

    return result;
  }
}
