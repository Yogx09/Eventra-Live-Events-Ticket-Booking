import path from 'node:path';
import cors from 'cors';
import express, { type Express } from 'express';
import { createDatabaseClient, type DbClient } from './db/database';
import { seedDatabase } from './db/seed';
import { createAuthMiddleware } from './middleware/authMiddleware';
import { errorHandler } from './middleware/errorHandler';
import { createAuthRouter } from './routes/authRoutes';
import { createBookingRouter } from './routes/bookingRoutes';
import { createEventRouter } from './routes/eventRoutes';
import { createInterestRouter } from './routes/interestRoutes';
import { AuthService } from './services/authService';
import { BookingService } from './services/bookingService';
import { EventService } from './services/eventService';
import { InterestService } from './services/interestService';

export interface AppConfig {
  dbPath?: string;
  tursoUrl?: string;
  tursoAuthToken?: string;
  jwtSecret?: string;
  autoSeed?: boolean;
}

export interface AppInstance {
  app: Express;
  db: DbClient;
  authService: AuthService;
  eventService: EventService;
  bookingService: BookingService;
  interestService: InterestService;
  ensureInitialized: () => Promise<void>;
  close: () => void;
}

export function createApp(config: AppConfig = {}): AppInstance {
  const tursoUrl = config.dbPath
    ? undefined
    : (config.tursoUrl ?? process.env.TURSO_DATABASE_URL);
  const tursoAuthToken = config.tursoAuthToken ?? process.env.TURSO_AUTH_TOKEN;
  const dbPath =
    config.dbPath ??
    process.env.DB_PATH ??
    path.resolve(process.cwd(), 'data', 'events.db');
  const jwtSecret =
    config.jwtSecret ??
    process.env.JWT_SECRET ??
    'dev-event-ticket-booking-secret-change-in-prod';

  const db = createDatabaseClient({ dbPath, tursoUrl, tursoAuthToken });
  const authService = new AuthService(db, jwtSecret);
  const eventService = new EventService(db);
  const bookingService = new BookingService(db, eventService);
  const interestService = new InterestService(db, eventService);
  const { authenticate, requireAdmin } = createAuthMiddleware(authService);

  let initPromise: Promise<void> | null = null;
  const ensureInitialized = async (): Promise<void> => {
    if (!initPromise) {
      initPromise = (async () => {
        try {
          await db.ensureReady();
          if (config.autoSeed) {
            await seedDatabase(authService, eventService);
          }
        } catch (err) {
          initPromise = null;
          throw err;
        }
      })();
    }
    await initPromise;
  };

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.use((_req, _res, next) => {
    ensureInitialized().then(() => next()).catch(next);
  });

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      database: db.mode,
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/auth', createAuthRouter(authService, authenticate));
  app.use(
    '/api/events',
    createEventRouter(eventService, bookingService, authenticate, requireAdmin, interestService)
  );
  app.use('/api/bookings', createBookingRouter(bookingService, authenticate));
  app.use('/api/interests', createInterestRouter(interestService, authenticate));

  app.use(errorHandler);

  return {
    app,
    db,
    authService,
    eventService,
    bookingService,
    interestService,
    ensureInitialized,
    close: () => {
      db.close();
    }
  };
}
