import { createApp } from '../backend/src/app';

const fallbackDbPath = process.env.DB_PATH ?? '/tmp/eventhub.db';

const instance = createApp({
  dbPath: process.env.TURSO_DATABASE_URL ? undefined : fallbackDbPath,
  tursoUrl: process.env.TURSO_DATABASE_URL,
  tursoAuthToken: process.env.TURSO_AUTH_TOKEN,
  jwtSecret: process.env.JWT_SECRET,
  autoSeed: true
});

export default instance.app;
