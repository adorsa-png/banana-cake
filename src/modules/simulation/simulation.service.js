import { randomUUID } from 'node:crypto';
import { AppError } from '../../app-error.js';
import {
  ALGORITHM,
  DIRECTION,
  Simulation,
  createSimulationSchema,
  compareSimulationSchema,
} from './simulation.entity.js';
import { runAlgorithm } from './algorithms/index.js';

export class SimulationService {
  #repository;
  #seekRateMsPerCylinder;

  constructor({ repository, seekRateMsPerCylinder = 1 }) {
    this.#repository = repository;
    this.#seekRateMsPerCylinder = seekRateMsPerCylinder;
  }

  // validating, computing, and creating the data
  runAndSave(input) {
    const parsed = createSimulationSchema.parse(input);
    const result = runAlgorithm(parsed.algorithm, {
      diskSize: parsed.diskSize,
      initialHead: parsed.initialHead,
      direction: parsed.direction ?? null,
      requests: parsed.requests,
      seekRateMsPerCylinder: this.#seekRateMsPerCylinder,
    });

    const entity = new Simulation({
      id: randomUUID(),
      label: parsed.label ?? null,
      algorithm: parsed.algorithm,
      diskSize: parsed.diskSize,
      initialHead: parsed.initialHead,
      direction: parsed.direction ?? null,
      requests: parsed.requests,
      result,
      createdAt: new Date().toISOString(),
    });

    return this.#repository.create(entity);
  }

  // reading one simulation by id
  getById(id) {
    const entity = this.#repository.findById(id);
    if (!entity) throw new AppError(404, 'NOT_FOUND', `Simulation ${id} not found`);
    return entity;
  }

  // reading the list of simulations
  list({ algorithm, limit, offset } = {}) {
    return this.#repository.findMany({ algorithm, limit, offset });
  }

  // deleting the simulation
  remove(id) {
    const removed = this.#repository.deleteById(id);
    if (!removed) throw new AppError(404, 'NOT_FOUND', `Simulation ${id} not found`);
  }

  // validating and comparing both algorithms
  compare(input) {
    const parsed = compareSimulationSchema.parse(input);
    const cscanDirection = parsed.direction ?? DIRECTION.UP;

    const common = {
      diskSize: parsed.diskSize,
      initialHead: parsed.initialHead,
      requests: parsed.requests,
      seekRateMsPerCylinder: this.#seekRateMsPerCylinder,
    };

    const sstf = runAlgorithm(ALGORITHM.SSTF, { ...common, direction: null });
    const cscan = runAlgorithm(ALGORITHM.CSCAN, { ...common, direction: cscanDirection });

    return {
      diskSize: parsed.diskSize,
      initialHead: parsed.initialHead,
      requests: parsed.requests,
      cscanDirection,
      sstf,
      cscan,
      delta: {
        totalMovement: cscan.metrics.totalMovement - sstf.metrics.totalMovement,
        averageSeek: cscan.metrics.averageSeek - sstf.metrics.averageSeek,
      },
    };
  }
}
