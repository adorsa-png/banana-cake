import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import request from 'supertest';
import { applyMigrations } from '../src/db/migrate.js';
import { createApp } from '../src/app.js';

const ORIGIN = 'http://localhost:5173';

const createBody = {
  label: 'Lecture example',
  diskSize: 200,
  initialHead: 53,
  requests: [98, 183, 37, 122, 14, 124, 65, 67],
  algorithm: 'SSTF',
};

const cscanBody = { ...createBody, algorithm: 'CSCAN', direction: 'UP' };

describe('API', () => {
  let app;
  let db;

  beforeEach(() => {
    db = new Database(':memory:');
    applyMigrations(db);
    app = createApp({ db, corsOrigins: [ORIGIN], enableLogger: false });
  });

  test('GET /api/v1/health', async () => {
    const res = await request(app).get('/api/v1/health');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { status: 'ok' });
  });

  test('POST /api/v1/simulations creates SSTF run with 201 envelope', async () => {
    const res = await request(app).post('/api/v1/simulations').send(createBody);
    assert.equal(res.status, 201);
    const data = res.body.data;
    assert.ok(data.id);
    assert.equal(data.label, 'Lecture example');
    assert.equal(data.algorithm, 'SSTF');
    assert.equal(data.direction, null);
    assert.deepEqual(data.requests, createBody.requests);
    assert.deepEqual(data.result.serviceOrder, [65, 67, 37, 14, 98, 122, 124, 183]);
    assert.equal(data.result.metrics.totalMovement, 236);
    assert.equal(data.result.metrics.averageSeek, 29.5);
    assert.equal(data.result.metrics.estimatedSeekTimeMs, 236);
    assert.equal(data.result.steps[0].type, 'service');
    assert.ok(data.createdAt);
  });

  test('POST creates C-SCAN run', async () => {
    const res = await request(app).post('/api/v1/simulations').send(cscanBody);
    assert.equal(res.status, 201);
    assert.equal(res.body.data.direction, 'UP');
    assert.equal(res.body.data.result.metrics.totalMovement, 382);
  });

  test('422 validation errors per invariant', async () => {
    const cases = [
      { body: { ...createBody, diskSize: 1 }, path: 'diskSize' },
      { body: { ...createBody, initialHead: 200 }, path: 'initialHead' },
      { body: { ...createBody, requests: [] }, path: 'requests' },
      { body: { ...createBody, requests: [10, 200] }, path: 'requests[1]' },
      { body: { ...createBody, algorithm: 'CSCAN' }, path: 'direction' },
      { body: { ...createBody, algorithm: 'CSCAN', direction: 'SIDEWAYS' }, path: 'direction' },
      { body: { ...createBody, direction: 'UP' }, path: 'direction' },
      { body: { ...createBody, label: 'x'.repeat(81) }, path: 'label' },
    ];

    for (const { body, path } of cases) {
      const res = await request(app).post('/api/v1/simulations').send(body);
      assert.equal(res.status, 422, JSON.stringify(body));
      assert.equal(res.body.error.code, 'VALIDATION_ERROR');
      assert.equal(res.body.error.message, 'Invalid simulation input');
      assert.ok(
        res.body.error.details.some((d) => d.path === path),
        `expected path ${path}, got ${JSON.stringify(res.body.error.details)}`,
      );
    }
  });

  test('malformed JSON returns 400 BAD_REQUEST', async () => {
    const res = await request(app)
      .post('/api/v1/simulations')
      .set('Content-Type', 'application/json')
      .send('{"diskSize":');
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'BAD_REQUEST');
  });

  test('list, get, delete flow', async () => {
    const created = await request(app).post('/api/v1/simulations').send(createBody);
    const created2 = await request(app).post('/api/v1/simulations').send(cscanBody);
    const id1 = created.body.data.id;
    const id2 = created2.body.data.id;

    const list = await request(app).get('/api/v1/simulations');
    assert.equal(list.status, 200);
    assert.equal(list.body.meta.total, 2);
    assert.equal(list.body.meta.limit, 20);
    assert.equal(list.body.meta.offset, 0);
    assert.equal(list.body.data.length, 2);
    assert.equal(list.body.data[0].id, id2);
    assert.equal(list.body.data[0].requestCount, 8);
    assert.equal(list.body.data[0].totalMovement, 382);
    assert.equal(list.body.data[0].result, undefined);

    const filtered = await request(app).get('/api/v1/simulations?algorithm=SSTF&limit=1&offset=0');
    assert.equal(filtered.body.meta.total, 1);
    assert.equal(filtered.body.data[0].id, id1);

    const page = await request(app).get('/api/v1/simulations?limit=1&offset=1');
    assert.equal(page.body.data.length, 1);
    assert.equal(page.body.data[0].id, id1);

    const badQuery = await request(app).get('/api/v1/simulations?algorithm=FCFS');
    assert.equal(badQuery.status, 422);

    const detail = await request(app).get(`/api/v1/simulations/${id1}`);
    assert.equal(detail.status, 200);
    assert.deepEqual(detail.body.data.result.serviceOrder, [65, 67, 37, 14, 98, 122, 124, 183]);

    const missing = await request(app).get('/api/v1/simulations/00000000-0000-4000-8000-000000000000');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.error.code, 'NOT_FOUND');

    const invalidId = await request(app).get('/api/v1/simulations/not-a-uuid');
    assert.equal(invalidId.status, 422);

    const del = await request(app).delete(`/api/v1/simulations/${id1}`);
    assert.equal(del.status, 204);
    assert.equal(del.text, '');

    const delAgain = await request(app).delete(`/api/v1/simulations/${id1}`);
    assert.equal(delAgain.status, 404);
  });

  test('POST /api/v1/simulations/compare returns both, saves nothing', async () => {
    const res = await request(app)
      .post('/api/v1/simulations/compare')
      .send({ diskSize: 200, initialHead: 53, requests: createBody.requests, direction: 'UP' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.sstf.metrics.totalMovement, 236);
    assert.equal(res.body.data.cscan.metrics.totalMovement, 382);
    assert.equal(res.body.data.delta.totalMovement, 146);

    const compareDefaultDir = await request(app)
      .post('/api/v1/simulations/compare')
      .send({ diskSize: 200, initialHead: 53, requests: createBody.requests });
    assert.equal(compareDefaultDir.status, 200);
    assert.equal(compareDefaultDir.body.data.cscanDirection, 'UP');

    const list = await request(app).get('/api/v1/simulations');
    assert.equal(list.body.meta.total, 0);
  });

  test('unknown route returns 404 envelope', async () => {
    const res = await request(app).get('/api/v1/nope');
    assert.equal(res.status, 404);
    assert.equal(res.body.error.code, 'NOT_FOUND');
  });

  test('CORS: allowed origin, disallowed origin, preflight, and error responses', async () => {
    const allowed = await request(app).get('/api/v1/health').set('Origin', ORIGIN);
    assert.equal(allowed.headers['access-control-allow-origin'], ORIGIN);

    const disallowed = await request(app).get('/api/v1/health').set('Origin', 'http://evil.example');
    assert.equal(disallowed.headers['access-control-allow-origin'], undefined);

    const preflight = await request(app)
      .options('/api/v1/simulations')
      .set('Origin', ORIGIN)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'Content-Type');
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers['access-control-allow-origin'], ORIGIN);
    assert.equal(preflight.headers['access-control-allow-credentials'], undefined);

    const errorRes = await request(app)
      .post('/api/v1/simulations')
      .set('Origin', ORIGIN)
      .send({ ...createBody, requests: [] });
    assert.equal(errorRes.status, 422);
    assert.equal(errorRes.headers['access-control-allow-origin'], ORIGIN);

    const notFoundRes = await request(app).get('/api/v1/nope').set('Origin', ORIGIN);
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundRes.headers['access-control-allow-origin'], ORIGIN);
  });
});
