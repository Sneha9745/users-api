import { pageLinks } from '../utils/query.js';

export class UsersController {
  constructor(usersService, {
    queryService = usersService,
    commandService = usersService,
    eventStore = null,
  } = {}) {
    this.usersService = usersService;
    this.queryService = queryService;
    this.commandService = commandService;
    this.eventStore = eventStore;
  }

  list = async (req, res) => {
    const { data, meta } = await this.queryService.list(req.query);
    res.json({ data, meta, links: pageLinks(req, meta) });
  };

  getById = async (req, res) => {
    const user = await this.queryService.getById(req.params.id);
    const { _cache, ...data } = user;

    if (typeof res.setHeader === 'function') {
      res.setHeader('X-Cache', _cache ?? 'MISS');
    }

    res.json({ data });
  };

  create = async (req, res) => {
    const user = await this.commandService.create(req.body);
    res.status(201).location(`${req.baseUrl}/${user.id}`).json({ data: user });
  };

  update = async (req, res) => {
    const user = await this.commandService.update(req.params.id, req.body);
    res.json({ data: user });
  };

  changeRole = async (req, res) => {
    const user = await this.commandService.changeRole(
      req.params.id,
      req.body.role,
    );
    res.json({ data: user });
  };

  remove = async (req, res) => {
    await this.commandService.remove(req.params.id);
    res.status(204).end();
  };

  events = async (req, res) => {
    const events = await this.eventStore.listForAggregate(req.params.id);
    res.json({ data: events });
  };
}
