import { Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { validateBody } from '../middleware/validate-body.js';
import { changePasswordSchema, loginSchema } from '../validators/auth.schema.js';
import { createUserSchema } from '../validators/user.schema.js';

export function createAuthRouter({
  authController: c,
  authenticate,
  redis,
  authRateLimit,
  verifyOrigin,
}) {
  const router = Router();

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip)}:${String(req.body?.email ?? '').toLowerCase()}`,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    store: new RedisStore({
      sendCommand: (command, ...args) => redis.call(command, ...args),
      prefix: 'rl:login:',
    }),
    message: {
      title: 'Too Many Requests',
      detail: 'Too many attempts, please try again in 15 minutes',
    },
  });

  // Public routes
  router.post('/register', authRateLimit, validateBody(createUserSchema), c.register);
  router.post('/login', loginLimiter, validateBody(loginSchema), c.login);
  router.post('/refresh', verifyOrigin, c.refresh);
  router.post('/logout', verifyOrigin, c.logout);

  router.get('/github', c.githubStart);
  router.get('/github/callback', c.githubCallback);

  // Logged-in users
  router.get('/me', authenticate, c.me);
  router.patch('/password', authenticate, validateBody(changePasswordSchema), c.changePassword);

  return router;
}
