import mongoose from 'mongoose';
import { env } from './env';
import { logger } from './logger';

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) return;
  await mongoose.connect(env.mongodbUri);
  logger.info({ uri: env.mongodbUri }, 'Connected to MongoDB');
}
