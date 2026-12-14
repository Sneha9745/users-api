export class FakeRedis {
  constructor() {
    this.data = new Map();
    this.sets = new Map();
    this.expirations = new Map();
  }

  isExpired(key) {
    const expiresAt = this.expirations.get(key);
    if (expiresAt && expiresAt <= Date.now()) {
      this.data.delete(key);
      this.sets.delete(key);
      this.expirations.delete(key);
      return true;
    }
    return false;
  }

  async set(key, value, mode, seconds) {
    this.data.set(key, value);
    if (mode === 'EX') {
      this.expirations.set(key, Date.now() + seconds * 1000);
    }
    return 'OK';
  }

  async get(key) {
    if (this.isExpired(key)) return null;
    return this.data.get(key) ?? null;
  }

  async del(...keys) {
    let deleted = 0;

    for (const key of keys) {
      const existed = this.data.has(key) || this.sets.has(key);
      this.data.delete(key);
      this.sets.delete(key);
      this.expirations.delete(key);
      if (existed) deleted += 1;
    }

    return deleted;
  }

  async exists(key) {
    if (this.isExpired(key)) return 0;
    return this.data.has(key) || this.sets.has(key) ? 1 : 0;
  }

  async sadd(key, value) {
    if (this.isExpired(key)) this.sets.delete(key);
    if (!this.sets.has(key)) this.sets.set(key, new Set());
    const set = this.sets.get(key);
    const size = set.size;
    set.add(value);
    return set.size > size ? 1 : 0;
  }

  async expire(key, seconds) {
    if (!this.data.has(key) && !this.sets.has(key)) return 0;
    this.expirations.set(key, Date.now() + seconds * 1000);
    return 1;
  }

  async ttl(key) {
    if (this.isExpired(key)) return -2;
    if (!this.data.has(key) && !this.sets.has(key)) return -2;
    const expiresAt = this.expirations.get(key);
    if (!expiresAt) return -1;
    return Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
  }

  async keys(pattern) {
    const prefix = pattern.replace('*', '');
    const allKeys = [...this.data.keys(), ...this.sets.keys()];
    return allKeys.filter(
      (key) => key.startsWith(prefix) && !this.isExpired(key),
    );
  }

  async mget(...keys) {
    return Promise.all(keys.map((key) => this.get(key)));
  }

  pipeline() {
    const commands = [];
    const pipeline = {};

    for (const method of ['set', 'sadd', 'expire']) {
      pipeline[method] = (...args) => {
        commands.push(() => this[method](...args));
        return pipeline;
      };
    }

    pipeline.exec = async () => {
      const results = [];
      for (const command of commands) {
        results.push([null, await command()]);
      }
      return results;
    };

    return pipeline;
  }
}
