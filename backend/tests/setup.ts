import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let mongoServer: MongoMemoryServer | null = null;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.ADMIN_SETUP_CODE = 'NEXORA-ADMIN-2026';
  process.env.JWT_SECRET = 'test_jwt_secret_nexora';

  const localTestUri = 'mongodb://127.0.0.1:27017/nexora_ai_test';
  try {
    await mongoose.connect(localTestUri, { serverSelectionTimeoutMS: 1200 });
  } catch {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  }
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});
