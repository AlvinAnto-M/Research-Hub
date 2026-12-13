import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withRetry } from '../server/lib/retry.js';
test('recovers from temporary provider unavailability', async () => {
  let calls = 0;
  const delays = [];
  const value = await withRetry(async () => { if (++calls < 3) throw { code: 503 }; return 'ok'; }, { wait: async ms => delays.push(ms) });
  assert.equal(value, 'ok');
  assert.deepEqual(delays, [1000, 2000]);
});
test('does not retry invalid credentials or invalid input', async () => {
  let calls = 0;
  await assert.rejects(withRetry(async () => { calls++; throw new Error('Invalid credential'); }));
  assert.equal(calls, 1);
});
test('stops after the retry limit', async () => {
  let calls = 0;
  await assert.rejects(withRetry(async () => { calls++; throw { code: 503 }; }, { wait: async () => {} }));
  assert.equal(calls, 3);
});
