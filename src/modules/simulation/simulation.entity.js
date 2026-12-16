import { z } from 'zod';

export const ALGORITHM = Object.freeze({ SSTF: 'SSTF', CSCAN: 'CSCAN' });
export const DIRECTION = Object.freeze({ UP: 'UP', DOWN: 'DOWN' });

const algorithmSchema = z.enum([ALGORITHM.SSTF, ALGORITHM.CSCAN]);
const directionSchema = z.enum([DIRECTION.UP, DIRECTION.DOWN]);

const baseInputFields = {
  label: z.string().trim().max(80, 'Label must be at most 80 characters').nullable().optional(),
  diskSize: z.number().int('diskSize must be an integer').min(2, 'diskSize must be at least 2').max(10_000, 'diskSize must be at most 10000'),
  initialHead: z.number().int('initialHead must be an integer').min(0, 'initialHead must be >= 0'),
  requests: z.array(z.number().int('Each request must be an integer')).min(1, 'At least one request is required').max(1_000, 'At most 1000 requests are allowed'),
};

// checking the head and requests fit inside the disk
function addGeometryChecks(schema) {
  return schema.superRefine((input, ctx) => {
    if (input.initialHead > input.diskSize - 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['initialHead'],
        message: `initialHead must be <= ${input.diskSize - 1}`,
      });
    }

    input.requests.forEach((request, index) => {
      if (request < 0 || request > input.diskSize - 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['requests', index],
          message: `Must be between 0 and ${input.diskSize - 1}`,
        });
      }
    });
  });
}

// checking the create input and direction rules
export const createSimulationSchema = addGeometryChecks(
  z
    .object({
      ...baseInputFields,
      algorithm: algorithmSchema,
      direction: directionSchema.nullable().optional(),
    })
    .superRefine((input, ctx) => {
      if (input.algorithm === ALGORITHM.CSCAN && input.direction == null) {
        ctx.addIssue({
          code: 'custom',
          path: ['direction'],
          message: 'direction is required when algorithm is CSCAN',
        });
      }
      if (input.algorithm === ALGORITHM.SSTF && input.direction != null) {
        ctx.addIssue({
          code: 'custom',
          path: ['direction'],
          message: 'direction must be absent when algorithm is SSTF',
        });
      }
    }),
);

// checking the compare input
export const compareSimulationSchema = addGeometryChecks(
  z.object({
    ...baseInputFields,
    direction: directionSchema.nullable().optional(),
  }),
);

// checking the list query numbers
export const listSimulationsQuerySchema = z.object({
  algorithm: algorithmSchema.optional(),
  limit: z.coerce.number().int('limit must be an integer').min(1, 'limit must be >= 1').max(100, 'limit must be <= 100').default(20),
  offset: z.coerce.number().int('offset must be an integer').min(0, 'offset must be >= 0').default(0),
});

// checking the simulation id
export const simulationIdParamSchema = z.object({
  id: z.string().uuid('id must be a valid UUID'),
});

// freezing the entity and its nested objects
function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value)) deepFreeze(value[key]);
  }
  return value;
}

/**
 * @typedef {Object} SimulationStep
 * @property {number} order
 * @property {number} from
 * @property {number} to
 * @property {number} distance
 * @property {number} cumulative
 * @property {'service'|'return'} type
 */

/**
 * @typedef {Object} SimulationMetrics
 * @property {number} totalMovement
 * @property {number} serviceMovement
 * @property {number} returnMovement
 * @property {number} averageSeek
 * @property {number} estimatedSeekTimeMs
 */

/**
 * @typedef {Object} SimulationResult
 * @property {number[]} serviceOrder
 * @property {SimulationStep[]} steps
 * @property {SimulationMetrics} metrics
 */

/**
 * @typedef {Object} Simulation
 * @property {string} id
 * @property {string|null} label
 * @property {'SSTF'|'CSCAN'} algorithm
 * @property {number} diskSize
 * @property {number} initialHead
 * @property {'UP'|'DOWN'|null} direction
 * @property {number[]} requests
 * @property {SimulationResult} result
 * @property {string} createdAt
 */

/**
 * Domain entity built from already-validated fields. Frozen after construction.
 * @implements {Simulation}
 */
export class Simulation {
  // setting and freezing the entity data
  constructor({
    id,
    label = null,
    algorithm,
    diskSize,
    initialHead,
    direction = null,
    requests,
    result,
    createdAt,
  }) {
    this.id = id;
    this.label = label;
    this.algorithm = algorithm;
    this.diskSize = diskSize;
    this.initialHead = initialHead;
    this.direction = direction;
    this.requests = [...requests];
    this.result = result;
    this.createdAt = createdAt;
    deepFreeze(this);
  }
}
