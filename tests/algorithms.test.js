import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { runAlgorithm } from '../src/modules/simulation/algorithms/index.js';
import { ALGORITHM, DIRECTION } from '../src/modules/simulation/simulation.entity.js';

const CLASSIC_REQUESTS = [98, 183, 37, 122, 14, 124, 65, 67];

describe('SSTF', () => {
  test('golden vector', () => {
    const result = runAlgorithm(ALGORITHM.SSTF, {
      diskSize: 200,
      initialHead: 53,
      requests: CLASSIC_REQUESTS,
    });

    assert.deepEqual(result.serviceOrder, [65, 67, 37, 14, 98, 122, 124, 183]);
    assert.equal(result.metrics.totalMovement, 236);
    assert.equal(result.metrics.serviceMovement, 236);
    assert.equal(result.metrics.returnMovement, 0);
    assert.equal(result.metrics.averageSeek, 29.5);
    assert.equal(result.metrics.estimatedSeekTimeMs, 236);
    assert.equal(result.steps.length, CLASSIC_REQUESTS.length);
    assert.deepEqual(result.steps[0], {
      order: 1,
      from: 53,
      to: 65,
      distance: 12,
      cumulative: 12,
      type: 'service',
    });
  });

  test('tie-break chooses smaller cylinder first', () => {
    const result = runAlgorithm(ALGORITHM.SSTF, {
      diskSize: 200,
      initialHead: 50,
      requests: [60, 40],
    });
    assert.deepEqual(result.serviceOrder, [40, 60]);
    assert.equal(result.metrics.totalMovement, 30);
  });

  test('duplicates and request equal to head are served with distance 0', () => {
    const result = runAlgorithm(ALGORITHM.SSTF, {
      diskSize: 200,
      initialHead: 10,
      requests: [10, 10, 20],
    });
    assert.deepEqual(result.serviceOrder, [10, 10, 20]);
    assert.deepEqual(result.steps.map((s) => s.distance), [0, 0, 10]);
    assert.equal(result.metrics.totalMovement, 10);
  });
});

describe('C-SCAN', () => {
  test('golden vector UP', () => {
    const result = runAlgorithm(ALGORITHM.CSCAN, {
      diskSize: 200,
      initialHead: 53,
      requests: CLASSIC_REQUESTS,
      direction: DIRECTION.UP,
    });

    assert.deepEqual(result.serviceOrder, [65, 67, 98, 122, 124, 183, 14, 37]);
    assert.equal(result.metrics.serviceMovement, 183);
    assert.equal(result.metrics.returnMovement, 199);
    assert.equal(result.metrics.totalMovement, 382);
    const returnSteps = result.steps.filter((s) => s.type === 'return');
    assert.equal(returnSteps.length, 1);
    assert.deepEqual(
      { from: returnSteps[0].from, to: returnSteps[0].to, distance: returnSteps[0].distance },
      { from: 199, to: 0, distance: 199 },
    );
  });

  test('DOWN mirrors UP', () => {
    const result = runAlgorithm(ALGORITHM.CSCAN, {
      diskSize: 200,
      initialHead: 53,
      requests: CLASSIC_REQUESTS,
      direction: DIRECTION.DOWN,
    });

    assert.deepEqual(result.serviceOrder, [37, 14, 183, 124, 122, 98, 67, 65]);
    assert.equal(result.metrics.serviceMovement, 187);
    assert.equal(result.metrics.returnMovement, 199);
    assert.equal(result.metrics.totalMovement, 386);
    const returnStep = result.steps.find((s) => s.type === 'return');
    assert.deepEqual(
      { from: returnStep.from, to: returnStep.to, distance: returnStep.distance },
      { from: 0, to: 199, distance: 199 },
    );
  });

  test('no wrap when all requests are ahead in the sweep direction', () => {
    const result = runAlgorithm(ALGORITHM.CSCAN, {
      diskSize: 200,
      initialHead: 50,
      requests: [60, 80, 90],
      direction: DIRECTION.UP,
    });
    assert.deepEqual(result.serviceOrder, [60, 80, 90]);
    assert.equal(result.metrics.returnMovement, 0);
    assert.equal(result.metrics.totalMovement, 40);
    assert.ok(result.steps.every((s) => s.type === 'service'));
  });

  test('single request', () => {
    const result = runAlgorithm(ALGORITHM.CSCAN, {
      diskSize: 100,
      initialHead: 40,
      requests: [40],
      direction: DIRECTION.UP,
    });
    assert.deepEqual(result.serviceOrder, [40]);
    assert.equal(result.metrics.totalMovement, 0);
  });

  test('head at disk boundaries', () => {
    const atZero = runAlgorithm(ALGORITHM.CSCAN, {
      diskSize: 100,
      initialHead: 0,
      requests: [10, 20],
      direction: DIRECTION.UP,
    });
    assert.deepEqual(atZero.serviceOrder, [10, 20]);
    assert.equal(atZero.metrics.returnMovement, 0);

    const atEnd = runAlgorithm(ALGORITHM.CSCAN, {
      diskSize: 100,
      initialHead: 99,
      requests: [10, 20],
      direction: DIRECTION.DOWN,
    });
    assert.deepEqual(atEnd.serviceOrder, [20, 10]);
    assert.equal(atEnd.metrics.returnMovement, 0);
  });
});
