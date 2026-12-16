import { randomUUID } from 'node:crypto';
import { AppError } from '../../app-error.js';
import {
  ALGORITHM,
  DIRECTION,
  createSimulation,
  createSimulationSchema,
  compareSimulationSchema,
} from './simulation.entity.js';
import { runAlgorithm } from './algorithms/index.js';

export function createSimulationService({ repository, seekRateMsPerCylinder = 1 }) {
  return {
    runAndSave(input) {
      const parsed = createSimulationSchema.parse(input);
      const result = runAlgorithm(parsed.algorithm, {
        diskSize: parsed.diskSize,
        initialHead: parsed.initialHead,
        direction: parsed.direction ?? null,
        requests: parsed.requests,
        seekRateMsPerCylinder,
      });

      const entity = createSimulation({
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

      return repository.create(entity);
    },

    getById(id) {
      const entity = repository.findById(id);
      if (!entity) throw new AppError(404, 'NOT_FOUND', `Simulation ${id} not found`);
      return entity;
    },

    list({ algorithm, limit, offset } = {}) {
      return repository.findMany({ algorithm, limit, offset });
    },

    remove(id) {
      const removed = repository.deleteById(id);
      if (!removed) throw new AppError(404, 'NOT_FOUND', `Simulation ${id} not found`);
    },

    compare(input) {
      const parsed = compareSimulationSchema.parse(input);
      const cscanDirection = parsed.direction ?? DIRECTION.UP;

      const common = {
        diskSize: parsed.diskSize,
        initialHead: parsed.initialHead,
        requests: parsed.requests,
        seekRateMsPerCylinder,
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
    },
  };
}
