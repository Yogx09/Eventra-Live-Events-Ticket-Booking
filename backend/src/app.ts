import path from 'node:path';
import cors from 'cors';
import express, { type Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { createDatabase } from './db/database';
import { createAuthMiddleware } from './middleware/authMiddleware';
import { errorHandler } from './middleware/errorHandler';
import { createAuthRouter } from './routes/authRoutes';
import { createEventRouter } from './routes/eventRoutes';
import { AuthService } from './services/authService';
import { EventService } from './services/eventService';

export interface AppConfig {
  dbPath?: string;
  jwtSecret?: string;
}

export interface AppInstance {
  app: Express;
  db: DatabaseSync;
  authService: AuthService;
  eventService: EventService;
  close: () => void;
}

export function createApp(config: AppConfig = {}): AppInstance {
  const dbPath =
    config.dbPath ??
    process.env.DB_PATH ??
    path.resolve(process.cwd(), 'data', 'events.db');
  const jwtSecret =
    config.jwtSecret ??
    process.env.JWT_SECRET ??
    'dev-event-ticket-booking-secret-change-in-prod';

  const db = createDatabase(dbPath);
  const authService = new AuthService(db, jwtSecret);
  const eventService = new EventService(db);
  const { authenticate, requireAdmin } = createAuthMiddleware(authService);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', createAuthRouter(authService, authenticate));
  app.use('/api/events', createEventRouter(eventService, authenticate, requireAdmin));

  app.use(errorHandler);

  return {
    app,
    db,
    authService,
    eventService,
    close: () => {
      db.close();
    }
  };
}
