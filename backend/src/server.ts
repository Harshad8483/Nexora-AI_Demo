import { createApp } from './app';
import { connectDatabase } from './config/db';
import { env } from './config/env';
import { logger } from './config/logger';
import { runStandaloneSeed } from './services/seedService';

async function bootstrap() {
  await connectDatabase();
  await runStandaloneSeed();

  const app = createApp();
  app.listen(env.port, () => {
    logger.info(`Nexora AI Backend listening on http://localhost:${env.port}`);
    logger.info(`Swagger API Docs available at http://localhost:${env.port}/api-docs`);
  });
}

bootstrap().catch((err) => {
  logger.error({ err }, 'Failed to start backend server');
  process.exit(1);
});
