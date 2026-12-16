import { Simulation } from './simulation.entity.js';

export class SimulationRepository {
  #db;

  // storing the database connection
  constructor(db) {
    this.#db = db;
  }

  // reading a row and turning it into an entity
  #mapRow(row) {
    if (!row) return null;
    return new Simulation({
      id: row.id,
      label: row.label,
      algorithm: row.algorithm,
      diskSize: row.disk_size,
      initialHead: row.initial_head,
      direction: row.direction,
      requests: JSON.parse(row.requests),
      result: JSON.parse(row.result),
      createdAt: row.created_at,
    });
  }

  // creating the data
  create(entity) {
    const insert = this.#db.prepare(`
      INSERT INTO simulations (
        id, label, algorithm, disk_size, initial_head, direction,
        requests, request_count, total_movement, average_seek,
        result, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const now = new Date().toISOString();
    insert.run(
      entity.id,
      entity.label,
      entity.algorithm,
      entity.diskSize,
      entity.initialHead,
      entity.direction,
      JSON.stringify(entity.requests),
      entity.requests.length,
      entity.result.metrics.totalMovement,
      entity.result.metrics.averageSeek,
      JSON.stringify(entity.result),
      entity.createdAt,
      now,
    );
    return entity;
  }

  // reading one record by id
  findById(id) {
    const selectById = this.#db.prepare('SELECT * FROM simulations WHERE id = ?');
    return this.#mapRow(selectById.get(id));
  }

  // reading the list of records
  findMany({ algorithm, limit = 20, offset = 0 } = {}) {
    const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const safeOffset = Math.max(Number(offset) || 0, 0);

    const where = algorithm ? 'WHERE algorithm = ?' : '';
    const params = algorithm ? [algorithm] : [];

    const { total } = this.#db.prepare(`SELECT COUNT(*) AS total FROM simulations ${where}`).get(...params);
    const rows = this.#db
      .prepare(`SELECT * FROM simulations ${where} ORDER BY created_at DESC, rowid DESC LIMIT ? OFFSET ?`)
      .all(...params, safeLimit, safeOffset);

    return { items: rows.map((row) => this.#mapRow(row)), total };
  }

  // deleting the data
  deleteById(id) {
    const deleteById = this.#db.prepare('DELETE FROM simulations WHERE id = ?');
    return deleteById.run(id).changes > 0;
  }
}
