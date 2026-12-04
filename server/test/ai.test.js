// Checks how empty replies from OpenRouter are handled. No network calls.
process.env.NODE_ENV = 'test';
process.env.AI_PROVIDER = 'openrouter';
process.env.OPENROUTER_API_KEY = 'test-key';

import { test } from 'node:test';
import assert from 'node:assert/strict';

const { generateReply, systemPrompt } = await import('../src/services/ai.service.js');
const history = [{ role: 'user', content: 'hi' }];

// Replaces fetch so each call returns the next reply in the list.
function fakeOpenRouter(t, replies) {
  t.mock.method(console, 'warn', () => {});
  return t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ model: 'fake', choices: [{ message: { content: replies.shift() }, finish_reason: 'length' }] })
  );
}

test('an empty reply is retried once', async (t) => {
  const fetchMock = fakeOpenRouter(t, ['', 'Hello!']);
  assert.equal(await generateReply(history), 'Hello!');
  assert.equal(fetchMock.mock.callCount(), 2);
});

test('two empty replies → 502', async (t) => {
  const fetchMock = fakeOpenRouter(t, [null, '']);
  await assert.rejects(generateReply(history), { status: 502 });
  assert.equal(fetchMock.mock.callCount(), 2);
});

test('the system prompt includes the FAQ', () => {
  assert.match(systemPrompt(), /Company FAQ:/);
  assert.match(systemPrompt(), /Returns: accepted within 30 days/);
});
