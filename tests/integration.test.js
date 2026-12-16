import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import { applyMigrations } from '../src/db/migrate.js';
import { createSimulationRepository } from '../src/modules/simulation/simulation.repository.js';
import { createSimulationService } from '../src/modules/simulation/simulation.service.js';
import { ALGORITHM, DIRECTION } from '../src/modules/simulation/simulation.entity.js';

function setup() {
  const db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  applyMigrations(db);
  const repository = createSimulationRepository(db);
  const service = createSimulationService({ repository });
  return { db, repository, service };
}

const input = {
  label: 'Lecture example',
  diskSize: 200,
  initialHead: 53,
  requests: [98, 183, 37, 122, 14, 124, 65, 67],
  algorithm: ALGORITHM.CSCAN,
  direction: DIRECTION.UP,
};

describe('service + repository integration', () => {
  let ctx;
  beforeEach(() => {
    ctx = setup();
  });

  test('create → read back → delete with JSON round-trip', () => {
    const saved = ctx.service.runAndSave(input);
    assert.ok(saved.id);
    assert.equal(saved.label, 'Lecture example');
    assert.equal(saved.direction, 'UP');

    const fetched = ctx.service.getById(saved.id);
    assert.deepEqual(fetched, saved);
    assert.deepEqual(fetched.requests, input.requests);
    assert.equal(fetched.result.metrics.totalMovement, 382);

    const row = ctx.db.prepare('SELECT * FROM simulations WHERE id = ?').get(saved.id);
    assert.equal(row.request_count, 8);
    assert.equal(row.total_movement, 382);
    assert.equal(row.average_seek, 47.75);

    ctx.service.remove(saved.id);
    assert.throws(() => ctx.service.getById(saved.id), (err) => err.statusCode === 404 && err.code === 'NOT_FOUND');
    assert.throws(() => ctx.service.remove(saved.id), (err) => err.statusCode === 404);
  });

  test('list filters by algorithm, paginates and orders newest first', async () => {
    const a = ctx.service.runAndSave({ ...input, label: 'cscan' });
    await new Promise((r) => setTimeout(r, 5));
    const b = ctx.service.runAndSave({
      diskSize: 200,
      initialHead: 53,
      requests: [65, 67, 37],
      algorithm: ALGORITHM.SSTF,
      label: 'sstf',
    });
    await new Promise((r) => setTimeout(r, 5));
    const c = ctx.service.runAndSave({ ...input, label: 'cscan 2' });

    const all = ctx.service.list({ limit: 2, offset: 0 });
    assert.equal(all.total, 3);
    assert.deepEqual(all.items.map((i) => i.id), [c.id, b.id]);
    assert.deepEqual(ctx.service.list({ limit: 2, offset: 2 }).items.map((i) => i.id), [a.id]);

    const cscan = ctx.service.list({ algorithm: ALGORITHM.CSCAN, limit: 20, offset: 0 });
    assert.equal(cscan.total, 2);
    assert.deepEqual(cscan.items.map((i) => i.id), [c.id, a.id]);
  });

  test('not-found returns null from repository', () => {
    assert.equal(ctx.repository.findById('does-not-exist'), null);
    assert.equal(ctx.repository.deleteById('does-not-exist'), false);
  });

  test('CHECK constraints reject invalid rows inserted directly', () => {
    const insert = ctx.db.prepare(`
      INSERT INTO simulations (
        id, label, algorithm, disk_size, initial_head, direction,
        requests, request_count, total_movement, average_seek,
        result, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const base = ['id1', null, 'SSTF', 200, 53, null, '[1]', 1, 10, 10, '{}', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z'];

    // SSTF with direction violates the check.
    assert.throws(() =>
      insert.run(...base.map((v, i) => (i === 5 ? 'UP' : v))),
    );
    // C-SCAN without direction violates the check.
    assert.throws(() =>
      insert.run(...base.map((v, i) => (i === 2 ? 'CSCAN' : v))),
    );
    // initial_head >= disk_size violates the check.
    assert.throws(() =>
      insert.run(...base.map((v, i) => (i === 4 ? 200 : v))),
    );
    // Unknown algorithm violates the check.
    assert.throws(() =>
      insert.run(...base.map((v, i) => (i === 2 ? 'FCFS' : v))),
    );
  });

  test('compare computes both without persisting', () => {
    const result = ctx.service.compare({
      diskSize: 200,
      initialHead: 53,
      requests: input.requests,
      direction: 'UP',
    });
    assert.deepEqual(result.sstf.serviceOrder, [65, 67, 37, 14, 98, 122, 124, 183]);
    assert.equal(result.sstf.metrics.totalMovement, 236);
    assert.equal(result.cscan.metrics.totalMovement, 382);
    assert.equal(result.delta.totalMovement, 146);
    assert.equal(ctx.service.list({}).total, 0);
  });
});
