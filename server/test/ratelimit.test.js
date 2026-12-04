// Checks the rate limiters, which are switched off in the other tests.
process.env.NODE_ENV = 'test';
process.env.AI_PROVIDER = 'mock';
process.env.JWT_SECRET = 'test-secret';
process.env.RATE_LIMIT_ENABLED = 'true';

import { test, before, after } from 'node:test';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

const { connectDB, disconnectDB } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');

let mongo;
let app;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDB(mongo.getUri());
  app = createApp();
});

after(async () => {
  await disconnectDB();
  await mongo.stop();
});

test('chat: the 21st message within a minute → 429', async () => {
  const user = request.agent(app);
  await user.post('/api/auth/signup').send({ email: 'chat@example.com', password: 'password123' }).expect(201);
  for (let i = 0; i < 20; i += 1) {
    await user.post('/api/chat/send').send({ message: `hello ${i}` }).expect(200);
  }
  await user.post('/api/chat/send').send({ message: 'one too many' }).expect(429);
});

test('auth: the 11th failed login → 429', async () => {
  const bad = { email: 'nobody@example.com', password: 'wrongpass1' };
  for (let i = 0; i < 10; i += 1) {
    await request(app).post('/api/auth/login').send(bad).expect(401);
  }
  await request(app).post('/api/auth/login').send(bad).expect(429);
});
