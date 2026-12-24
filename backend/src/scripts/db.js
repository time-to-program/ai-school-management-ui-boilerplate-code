// A real MongoDB for local development, without installing one: npm run db
import { mkdirSync } from 'node:fs';
import { MongoMemoryServer } from 'mongodb-memory-server';

const dbPath = new URL('../../.data', import.meta.url).pathname;
mkdirSync(dbPath, { recursive: true });
const db = await MongoMemoryServer.create({
  instance: { port: 27017, dbName: 'school', dbPath, storageEngine: 'wiredTiger' },
});
console.log(`MongoDB on ${db.getUri()} (data in backend/.data)`);
process.on('SIGINT', async () => {
  await db.stop({ doCleanup: false });
  process.exit(0);
});
process.on('SIGTERM', async () => {
  await db.stop({ doCleanup: false });
  process.exit(0);
});
