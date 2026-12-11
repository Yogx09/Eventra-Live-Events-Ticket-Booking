import dotenv from 'dotenv';
import { createApp } from './app';
import { seedDatabase } from './db/seed';

dotenv.config();

const PORT = Number(process.env.PORT ?? 4000);
const instance = createApp();

async function start(): Promise<void> {
  await instance.ensureInitialized();
  await seedDatabase(instance.authService, instance.eventService);

  const server = instance.app.listen(PORT, () => {
    console.log(`EventHub API (${instance.db.mode}) running at http://localhost:${PORT}`);
  });

  function shutdown(): void {
    server.close(() => {
      instance.close();
      process.exit(0);
    });
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

void start();
