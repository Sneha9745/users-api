import { config } from './config/env.js';
import { AuthController } from './controllers/auth.controller.js';
import { AvatarController } from './controllers/avatar.controller.js';
import { UsersController } from './controllers/users.controller.js';
import { UserCache } from './cache/user-cache.js';
import { UsersQueryService } from './cqrs/users-query.service.js';
import { UsersCommandService } from './cqrs/users-command.service.js';
import { EventStore } from './events/event-store.js';
import { createAuthenticate } from './middleware/authenticate.js';
import {
  apiRateLimit,
  authRateLimit,
  corsPolicy,
  securityHeaders,
  verifyOrigin,
} from './middleware/security.js';
import { createImageUpload } from './middleware/upload.js';
import { RefreshTokensRepository } from './repositories/refresh-tokens.repository.js';
import { UsersRepository } from './repositories/users.repository.js';
import { AuthService } from './services/auth.service.js';
import { AvatarService } from './services/avatar.service.js';
import { GithubOAuthClient } from './services/github-oauth.client.js';
import { ImageService } from './services/image.service.js';
import { TokenService } from './services/token.service.js';
import { UsersService } from './services/users.service.js';
import { createPrisma } from './db/prisma.js';
import { createRedis } from './redis.js';
import { LocalDiskStorage } from './storage/local-disk.storage.js';
import { S3Storage } from './storage/s3.storage.js';

// Pick the storage implementation from config.
function createStorage(uploads) {
  if (uploads.driver === 's3') return new S3Storage(config.s3);
  return new LocalDiskStorage({
    dir: uploads.localDir,
    publicBaseUrl: uploads.publicBaseUrl,
  });
}

// Composition root. Overrides let tests inject fake repositories or clients.
export function createContainer(overrides = {}) {
  const prisma =
    overrides.prisma ??
    (overrides.usersRepository || overrides.usersService ? null : createPrisma());

  const redis = overrides.redis ?? createRedis();

  const usersRepository =
    overrides.usersRepository ?? (prisma ? new UsersRepository(prisma) : null);

  const refreshTokensRepository =
    overrides.refreshTokensRepository ?? new RefreshTokensRepository(redis);

  const usersService =
    overrides.usersService ??
    new UsersService(usersRepository, {
      hash: overrides.hashPassword,
      verify: overrides.verifyPassword,
    });

  const userCache = overrides.userCache ?? new UserCache(redis, {
    ttlSeconds: config.cacheUserTtlSeconds,
  });
  const eventStore = overrides.eventStore ?? (prisma
    ? new EventStore(prisma)
    : { append: async () => null, listForAggregate: async () => [] });
  const usersQueryService = new UsersQueryService(
    usersRepository, userCache, usersService,
  );
  const usersCommandService = new UsersCommandService(
    usersService, eventStore, userCache,
  );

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

  const uploads = { ...config.uploads, ...overrides.uploads };
  const storage = overrides.storage ?? createStorage(uploads);
  const avatarService = new AvatarService(
    usersService,
    new ImageService(),
    storage,
    { maxBytes: uploads.maxBytes },
  );

  const security = { ...config.security, ...overrides.security };

  return {
    prisma,
    redis,
    usersRepository,
    refreshTokensRepository,
    usersService,
    userCache,
    eventStore,
    usersQueryService,
    usersCommandService,
    tokenService,
    authService,
    githubClient,
    authenticate: createAuthenticate(tokenService),
    usersController: new UsersController(usersService, {
      queryService: usersQueryService,
      commandService: usersCommandService,
      eventStore,
    }),
    authController: new AuthController(authService, usersService, githubClient),
    storage,
    uploads,
    avatarService,
    avatarController: new AvatarController(avatarService),
    avatarUpload: createImageUpload({
      fieldName: 'avatar',
      maxBytes: uploads.maxBytes,
    }),
    security,
    securityHeaders: securityHeaders(),
    corsPolicy: corsPolicy(security.corsOrigins),
    verifyOrigin: verifyOrigin(security.corsOrigins),
    apiRateLimit: apiRateLimit(security.apiRateLimit),
    authRateLimit: authRateLimit(security.authRateLimit),
  };
}
