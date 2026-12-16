import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createSimulationSchema, ALGORITHM, DIRECTION } from '../src/modules/simulation/simulation.entity.js';

const validSstf = {
  diskSize: 200,
  initialHead: 53,
  requests: [98, 183, 37],
  algorithm: ALGORITHM.SSTF,
};

function issuesOf(input) {
  const result = createSimulationSchema.safeParse(input);
  assert.equal(result.success, false);
  return result.error.issues;
}

describe('createSimulationSchema', () => {
  test('accepts valid SSTF and C-SCAN input', () => {
    assert.equal(createSimulationSchema.safeParse(validSstf).success, true);
    assert.equal(
      createSimulationSchema.safeParse({ ...validSstf, algorithm: ALGORITHM.CSCAN, direction: DIRECTION.UP }).success,
      true,
    );
    assert.equal(createSimulationSchema.safeParse({ ...validSstf, direction: null }).success, true);
  });

  test('diskSize bounds', () => {
    assert.ok(issuesOf({ ...validSstf, diskSize: 1 }).some((i) => i.path[0] === 'diskSize'));
    assert.ok(issuesOf({ ...validSstf, diskSize: 10_001, initialHead: 0, requests: [0] }).some((i) => i.path[0] === 'diskSize'));
    assert.ok(issuesOf({ ...validSstf, diskSize: 10.5, initialHead: 0, requests: [0] }).some((i) => i.path[0] === 'diskSize'));
  });

  test('initialHead must be inside disk', () => {
    assert.ok(issuesOf({ ...validSstf, initialHead: -1 }).some((i) => i.path[0] === 'initialHead'));
    assert.ok(issuesOf({ ...validSstf, initialHead: 200 }).some((i) => i.path[0] === 'initialHead'));
    assert.equal(createSimulationSchema.safeParse({ ...validSstf, initialHead: 199 }).success, true);
  });

  test('requests count and range', () => {
    assert.ok(issuesOf({ ...validSstf, requests: [] }).some((i) => i.path[0] === 'requests'));
    assert.ok(issuesOf({ ...validSstf, requests: Array.from({ length: 1001 }, () => 1) }).some((i) => i.path[0] === 'requests'));
    const issues = issuesOf({ ...validSstf, requests: [10, 200] });
    const issue = issues.find((i) => i.path[0] === 'requests' && i.path[1] === 1);
    assert.ok(issue);
    assert.equal(issue.path.join('.'), 'requests.1');
  });

  test('C-SCAN requires direction', () => {
    const issues = issuesOf({ ...validSstf, algorithm: ALGORITHM.CSCAN });
    assert.ok(issues.some((i) => i.path[0] === 'direction'));
  });

  test('SSTF rejects direction', () => {
    const issues = issuesOf({ ...validSstf, direction: DIRECTION.UP });
    assert.ok(issues.some((i) => i.path[0] === 'direction'));
  });

  test('label trimmed and max 80 chars', () => {
    const parsed = createSimulationSchema.parse({ ...validSstf, label: '  hello  ' });
    assert.equal(parsed.label, 'hello');
    assert.ok(issuesOf({ ...validSstf, label: 'x'.repeat(81) }).some((i) => i.path[0] === 'label'));
  });

  test('duplicates and initialHead request allowed', () => {
    assert.equal(
      createSimulationSchema.safeParse({ ...validSstf, requests: [53, 53, 53] }).success,
      true,
    );
  });
});
