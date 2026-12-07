import { createApp } from './app.js';
import { closeDatabasePool, testDatabaseConnection } from './config/database.js';
import { env } from './config/environment.js';

async function bootstrap() {
  try {
    await testDatabaseConnection();
    console.log(`[Database] Connected to MySQL (${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME})`);
  } catch (error) {
    console.error('[Database] Initial MySQL connection check failed:', error);
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(
      `[Server] SalonEase API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`,
    );
  });

  const shutdown = async (signal: string) => {
    console.log(`[Server] Received ${signal}. Closing server and MySQL pool...`);
    server.close(async () => {
      await closeDatabasePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void bootstrap();
