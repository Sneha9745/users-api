import cookieParser from 'cookie-parser';
import express from 'express';
import { readFileSync } from 'node:fs';
import YAML from 'yaml';
import swaggerUi from 'swagger-ui-express';

import { config } from './config/env.js';
import { errorHandler } from './middleware/error-handler.js';
import { notFoundHandler } from './middleware/not-found.js';
import { requestId } from './middleware/request-id.js';
import { requestLogger } from './middleware/request-logger.js';
import { requireJson } from './middleware/require-json.js';
import { responseTime } from './middleware/response-time.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createUsersRouter } from './routes/users.routes.js';

const openapiDocument = YAML.parse(
  readFileSync(new URL('../openapi/openapi.yaml', import.meta.url), 'utf8')
);

export function createApp(container) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback');

  app.use(requestId);
  if (!config.isTest) app.use(requestLogger);
  app.use(requireJson);
  app.use(express.json({ limit: config.bodyLimit }));
  app.use(responseTime);
  app.use(cookieParser());

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', uptimeSec: Math.round(process.uptime()) });
  });

  app.get('/openapi.json', (req, res) => {
    res.json(openapiDocument);
  });

  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));

  app.use('/api/v1/auth', createAuthRouter(container));
  app.use('/api/v1/users', createUsersRouter(container));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
