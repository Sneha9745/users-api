import { config } from './config/env.js';
import { AuthController } from './controllers/auth.controller.js';
import { UsersController } from './controllers/users.controller.js';
import { createAuthenticate } from './middleware/authenticate.js';
import { RefreshTokensRepository } from './repositories/refresh-tokens.repository.js';
import { UsersRepository } from './repositories/users.repository.js';
import { AuthService } from './services/auth.service.js';
import { GithubOAuthClient } from './services/github-oauth.client.js';
import { TokenService } from './services/token.service.js';
import { UsersService } from './services/users.service.js';
import { createPool } from './db/pool.js';
import { createRedis } from './redis.js';

// Composition root. Overrides let tests inject fake repositories or clients.
export function createContainer(overrides = {}) {
  const pool =
    overrides.pool ??
    (overrides.usersRepository ? null : createPool());

  const redis = overrides.redis ?? createRedis();

  const usersRepository =
    overrides.usersRepository ?? new UsersRepository(pool);

  const refreshTokensRepository =
    overrides.refreshTokensRepository ?? new RefreshTokensRepository(redis);

  const usersService =
    overrides.usersService ??
    new UsersService(usersRepository, {
      hash: overrides.hashPassword,
      verify: overrides.verifyPassword,
    });

  const tokenService = new TokenService(
    refreshTokensRepository,
    { ...config.auth, ...overrides.auth },
    redis,
  );

  const authService = new AuthService(usersService, tokenService);

  const githubClient = new GithubOAuthClient(
    { ...config.github, ...overrides.github },
    { fetch: overrides.fetch },
  );

  return {
    pool,
    redis,
    usersRepository,
    refreshTokensRepository,
    usersService,
    tokenService,
    authService,
    githubClient,
    authenticate: createAuthenticate(tokenService),
    usersController: new UsersController(usersService),
    authController: new AuthController(authService, usersService, githubClient),
  };
}
