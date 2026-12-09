import express from 'express';
import cookieParser from 'cookie-parser';
import { ZodError } from 'zod';
import { HttpError } from './lib/errors.js';
import authRoutes from './routes/auth.js';
import libraryRoutes from './routes/library.js';
import contentRoutes from './routes/content.js';
import competitionRoutes from './routes/competitions.js';
import adminRoutes from './routes/admin.js';
import adminCompetitionRoutes from './routes/admin-competitions.js';
import adminAuthoringRoutes from './routes/admin-authoring.js';
import searchRoutes from './routes/search.js';
import { createMailer } from './lib/mail/index.js';

/**
 * Builds the Express app. The database is injected so a test can pass a double
 * and the server can pass the Prisma client.
 */
export function createApp({ db, config, mail }) {
  const app = express();
  // The transport is chosen once, from config, and injected into every request.
  // Tests pass their own, so nothing in the suite can reach the network.
  const mailer = mail ?? createMailer(config);
  app.locals.mailer = mailer;
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  // The app is served from its own origin in development (vite on 4173, the API
  // on 4000), so the browser needs permission to send the session cookie. Only
  // the configured origin is allowed, and only that origin is echoed back.
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && config.appOrigin && origin === config.appOrigin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'content-type');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
    }
    if (req.method === 'OPTIONS') return res.status(204).end();
    return next();
  });
  app.use((req, res, next) => {
    req.ctx = { db, config, mail: mailer };
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'sakinah-api' }));

  app.use('/auth', authRoutes);
  app.use('/users/me', libraryRoutes);
  app.use(competitionRoutes);
  app.use(adminRoutes);
  app.use(adminCompetitionRoutes);
  app.use(adminAuthoringRoutes);
  app.use(searchRoutes);
  app.use(contentRoutes);

  app.use((_req, res) => res.status(404).json({ error: { code: 'not_found', message: 'No such endpoint' } }));

  app.use((error, req, res, _next) => {
    if (error instanceof ZodError) {
      return res.status(400).json({
        error: { code: 'validation_failed', message: 'Request body is invalid', details: error.issues },
      });
    }
    if (error instanceof HttpError) {
      return res.status(error.status).json({ error: { code: error.code, message: error.message, details: error.details } });
    }
    if (error?.code === 'LICENCE_NOT_CLEARED') {
      return res.status(409).json({ error: { code: 'licence_not_cleared', message: error.message } });
    }
    if (error?.code === 'P2002') {
      return res.status(409).json({ error: { code: 'conflict', message: 'That record already exists' } });
    }
    // A 500 that leaves no trace is a bug you cannot fix: log it.
    (req.ctx?.logger?.error ?? console.error)(error);
    return res.status(500).json({ error: { code: 'internal_error', message: 'Something went wrong' } });
  });

  return app;
}
