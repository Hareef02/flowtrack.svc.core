import { app } from './app';
import { pool, verifyDatabaseConnection } from './config/db';
import { env } from './config/env';
import { logger } from './config/logger';
import { setupDatabase } from './database/setup';

async function startServer(): Promise<void> {
  try {
    await verifyDatabaseConnection();
    logger.info('Database connected successfully');
    await setupDatabase(pool);
    logger.info('Database setup completed successfully');

    const server = app.listen(env.port, () => {
      logger.info(`Server started successfully on port: ${env.port}`);
    });

    server.on('error', (error) => {
      logger.error(`Server failed to start on port: ${env.port}`, error);
      process.exit(1);
    });
  } catch (error) {
    logger.error('Database connection failed', error);
    process.exit(1);
  }
}

startServer();
