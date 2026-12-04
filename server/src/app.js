import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';

import { env } from './config/env.js';
import authRoutes from './routes/auth.routes.js';
import chatRoutes from './routes/chat.routes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  // Behind Render / Railway / nginx: trust the first proxy so req.ip and
  // secure cookies work correctly (needed for rate limiting too).
  if (env.isProd) app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_ORIGINS,
      credentials: true, // allow the auth cookie
    })
  );
  app.use(express.json({ limit: '20kb' }));
  app.use(cookieParser());
  if (!env.isTest) app.use(morgan(env.isProd ? 'combined' : 'dev'));

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      env: env.NODE_ENV,
      db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      ai: env.AI_PROVIDER,
    });
  });

  // Routes live under /api so they never clash with client-side routes like /chat.
  app.use('/api/auth', authRoutes);
  app.use('/api/chat', chatRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
