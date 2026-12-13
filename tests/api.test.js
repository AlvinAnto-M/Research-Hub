import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../server/app.js';

const samples = {
  'search-papers': [{ query: 'neural networks' }, { papers: [{ paperId: 'abc', title: 'Neural networks' }] }],
  'summarize-paper': [{ paperId: 'abc', title: 'Paper' }, { summary: 'Summary' }],
  'generate-bookmark-report': [{ paperId: 'abc' }, { report: 'Report' }],
  'generate-report-from-pdf': [{ pdfDataUri: 'data:application/pdf;base64,' + Buffer.from('%PDF-1.7\nTest fixture').toString('base64') }, { report: 'PDF report' }],
  'research-mentor-chat': [{ reportContext: 'Report', userQuery: 'What next?', history: [{ role: 'user', content: 'Hello' }] }, { response: 'Consider replication.' }],
};
function setup(overrides = {}) {
  const calls = [];
  const actions = Object.fromEntries(Object.entries(samples).map(([route, [_, output]]) => [route, async input => { calls.push([route, input]); return output; }]));
  const app = createApp({ verifyToken: async token => { if (token !== 'valid') throw new Error('Invalid'); return { uid: 'test-user' }; }, actions, ...overrides });
  return { app, calls };
}
test('health is public', async () => {
  const { app } = setup();
  const res = await request(app).get('/api/health').expect(200);
  assert.equal(res.body.status, 'ok');
});
for (const [route, [input, output]] of Object.entries(samples)) {
  test(`${route}: rejects missing and invalid authentication`, async () => {
    const { app, calls } = setup();
    await request(app).post('/api/' + route).send(input).expect(401);
    await request(app).post('/api/' + route).set('Authorization', 'Bearer invalid').send(input).expect(401);
    assert.equal(calls.length, 0);
  });
  test(`${route}: validates input before calling service`, async () => {
    const { app, calls } = setup();
    await request(app).post('/api/' + route).set('Authorization', 'Bearer valid').send({}).expect(400);
    assert.equal(calls.length, 0);
  });
  test(`${route}: preserves request and response contracts`, async () => {
    const { app, calls } = setup();
    const res = await request(app).post('/api/' + route).set('Authorization', 'Bearer valid').send(input).expect(200);
    assert.deepEqual(res.body, output);
    assert.deepEqual(calls, [[route, input]]);
  });
}
test('rejects fake PDF content', async () => {
  const { app, calls } = setup();
  await request(app).post('/api/generate-report-from-pdf').set('Authorization', 'Bearer valid').send({ pdfDataUri: 'data:application/pdf;base64,aGVsbG8=' }).expect(400);
  assert.equal(calls.length, 0);
});
test('rejects oversized PDF before invoking a service', async () => {
  const { app, calls } = setup();
  const buffer = Buffer.alloc(10 * 1024 * 1024 + 1, 65); buffer.write('%PDF-');
  await request(app).post('/api/generate-report-from-pdf').set('Authorization', 'Bearer valid').send({ pdfDataUri: 'data:application/pdf;base64,' + buffer.toString('base64') }).expect(400);
  assert.equal(calls.length, 0);
});
test('malformed JSON returns a useful error', async () => {
  const { app } = setup();
  await request(app).post('/api/search-papers').set('Authorization', 'Bearer valid').set('Content-Type', 'application/json').send('{broken').expect(400);
});
test('service failure preserves error response', async () => {
  const { app } = setup({ actions: { 'search-papers': async () => ({ error: 'Service unavailable' }) } });
  const res = await request(app).post('/api/search-papers').set('Authorization', 'Bearer valid').send({ query: 'quantum' }).expect(502);
  assert.equal(res.body.error, 'Service unavailable');
});
test('unexpected errors do not leak credentials', async () => {
  const { app } = setup({ actions: { 'search-papers': async () => { throw new Error('Internal failure'); } } });
  const res = await request(app).post('/api/search-papers').set('Authorization', 'Bearer valid').send({ query: 'quantum' }).expect(500);
  assert.ok(!res.body.error.includes('Internal failure'));
});
test('rate limiting returns JSON', async () => {
  const { app } = setup({ limit: 1 });
  await request(app).post('/api/search-papers').send({}).expect(401);
  const res = await request(app).post('/api/search-papers').send({}).expect(429);
  assert.ok(res.body.error);
});
test('unknown API routes never return the SPA', async () => {
  const { app } = setup();
  await request(app).get('/api/missing').set('Authorization', 'Bearer valid').expect(404).expect('Content-Type', /json/);
});
