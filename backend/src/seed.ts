import { connectDatabase } from './config/db';
import { runStandaloneSeed } from './services/seedService';
import mongoose from 'mongoose';

async function main() {
  await connectDatabase();
  await runStandaloneSeed();
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
