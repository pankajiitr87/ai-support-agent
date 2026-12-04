// Full API tests against an in-memory MongoDB, with the AI in mock mode.
// Run: npm test   (first run downloads a MongoDB binary, ~100 MB)
process.env.NODE_ENV = 'test';
process.env.AI_PROVIDER = 'mock';
process.env.JWT_SECRET = 'test-secret';

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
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

const creds = { name: 'Asha', email: 'Asha@Example.com', password: 'supersecret1' };

test('signup sets an httpOnly cookie and hides the password hash', async () => {
  const res = await request(app).post('/api/auth/signup').send(creds).expect(201);
  assert.equal(res.body.user.email, 'asha@example.com');
  assert.equal(res.body.user.passwordHash, undefined);
  const cookie = res.headers['set-cookie'][0];
  assert.match(cookie, /token=/);
  assert.match(cookie, /HttpOnly/);
});

test('duplicate signup → 409', async () => {
  await request(app).post('/api/auth/signup').send(creds).expect(409);
});

test('signup validation → 400', async () => {
  const res = await request(app).post('/api/auth/signup').send({ email: 'bad', password: '1' }).expect(400);
  assert.ok(res.body.error);
});

test('login: wrong password → 401, right password → 200', async () => {
  await request(app).post('/api/auth/login').send({ email: creds.email, password: 'wrongpass1' }).expect(401);
  await request(app).post('/api/auth/login').send({ email: 'nobody@x.com', password: 'whatever1' }).expect(401);
  await request(app).post('/api/auth/login').send({ email: creds.email, password: creds.password }).expect(200);
});

test('protected routes reject anonymous requests', async () => {
  await request(app).get('/api/auth/me').expect(401);
  await request(app).get('/api/chat/history').expect(401);
  await request(app).post('/api/chat/send').send({ message: 'hi' }).expect(401);
});

test('full chat flow: send, continue, history, isolation, delete, logout', async () => {
  const alice = request.agent(app);
  await alice.post('/api/auth/login').send({ email: creds.email, password: creds.password }).expect(200);
  const me = await alice.get('/api/auth/me').expect(200);
  assert.equal(me.body.user.email, 'asha@example.com');

  // New conversation
  const first = await alice.post('/api/chat/send').send({ message: 'Where is my order?' }).expect(200);
  const convoId = first.body.conversation.id;
  assert.equal(first.body.conversation.title, 'Where is my order?');
  assert.equal(first.body.reply.role, 'assistant');
  assert.ok(first.body.reply.content.length > 0);

  // Continue it
  await alice.post('/api/chat/send').send({ message: 'I want a refund', conversationId: convoId }).expect(200);

  const list = await alice.get('/api/chat/history').expect(200);
  assert.equal(list.body.conversations.length, 1);

  const convo = await alice.get(`/api/chat/history/${convoId}`).expect(200);
  assert.deepEqual(convo.body.messages.map((m) => m.role), ['user', 'assistant', 'user', 'assistant']);

  // Another user can't see or write to Alice's conversation
  const bob = request.agent(app);
  await bob.post('/api/auth/signup').send({ email: 'bob@example.com', password: 'bobpassword1' }).expect(201);
  await bob.get(`/api/chat/history/${convoId}`).expect(404);
  await bob.post('/api/chat/send').send({ message: 'hi', conversationId: convoId }).expect(404);
  const bobList = await bob.get('/api/chat/history').expect(200);
  assert.equal(bobList.body.conversations.length, 0);

  // Bad input
  await alice.post('/api/chat/send').send({ message: '   ' }).expect(400);
  await alice.get('/api/chat/history/not-an-id').expect(400);

  // Delete
  await alice.delete(`/api/chat/history/${convoId}`).expect(204);
  await alice.get(`/api/chat/history/${convoId}`).expect(404);

  // Logout clears the session
  await alice.post('/api/auth/logout').expect(200);
  await alice.get('/api/auth/me').expect(401);
});
