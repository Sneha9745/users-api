import { unauthorized } from '../utils/http-error.js';

// Authentication: checks token validity and Redis denylist.
export function createAuthenticate(tokenService) {
  return async function authenticate(req, res, next) {
    const [scheme, token] = (req.get('authorization') ?? '').split(' ');

    if (!/^Bearer$/i.test(scheme) || !token) {
      res.set('WWW-Authenticate', 'Bearer');
      return next(unauthorized('Missing Bearer access token'));
    }

    try {
      const payload = tokenService.verifyAccessToken(token);

      if (await tokenService.isAccessTokenDenied(payload.jti)) {
        throw unauthorized('Access token has been revoked');
      }

      req.user = payload;
      next();
    } catch (err) {
      res.set('WWW-Authenticate', 'Bearer error="invalid_token"');
      next(err);
    }
  };
}
