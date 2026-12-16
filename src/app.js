import express from 'express';
import { config } from './config/index.js';
import { getDb } from './db/connection.js';
import { createCors } from './middlewares/cors.js';
import { requestLogger } from './middlewares/request-logger.js';
import { notFound } from './middlewares/not-found.js';
import { errorHandler } from './middlewares/error-handler.js';
import { createRoutes } from './routes/index.js';

export function createApp({
  db = getDb(),
  corsOrigins = config.corsOrigins,
  seekRateMsPerCylinder = config.seekRateMsPerCylinder,
  enableLogger = true,
} = {}) {
  const app = express();

  // CORS is registered before everything else so error/404 responses carry its headers.
  app.use(createCors(corsOrigins));
  app.use(express.json());
  if (enableLogger) app.use(requestLogger);

  app.use('/api/v1', createRoutes({ db, seekRateMsPerCylinder }));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
