// Runs the API against a temporary in-memory MongoDB, so you can try the app
// without installing MongoDB or Docker. All data is lost when you stop it.
// Run: npm run dev:memory
import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';

dotenv.config({ path: '.env.development', quiet: true });
dotenv.config({ quiet: true });

const mongo = await MongoMemoryServer.create();

process.env.MONGODB_URI = mongo.getUri('ai-support');
process.env.JWT_SECRET ||= 'dev-memory-only-secret';
// Use the real AI if a key is configured, otherwise canned replies.
process.env.AI_PROVIDER ||= process.env.OPENROUTER_API_KEY ? 'openrouter' : 'mock';

console.log('[dev] using a temporary in-memory MongoDB (data is not saved)');
await import('../src/index.js');
