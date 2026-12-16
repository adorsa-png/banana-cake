import { describe, expect, test } from 'vitest';
import { parseInteger, parseRequestTokens, validateSimulationInput } from './validate.js';

const base = {
  label: '  Demo  ',
  diskSize: '200',
  initialHead: '53',
  direction: 'UP',
  algorithm: 'SSTF',
  requests: [98, 53],
};

describe('parseInteger', () => {
  test('accepts trimmed integers only', () => {
    expect(parseInteger(' 42 ')).toBe(42);
    expect(parseInteger('4.5')).toBeNull();
    expect(parseInteger('abc')).toBeNull();
    expect(parseInteger('')).toBeNull();
  });
});

describe('parseRequestTokens', () => {
  test('parses comma- and space-separated cylinders within disk size', () => {
    expect(parseRequestTokens('98, 183 37', '200')).toEqual([98, 183, 37]);
    expect(parseRequestTokens('  ', '200')).toBeNull();
    expect(parseRequestTokens('10, 200', '200')).toBeNull();
    expect(parseRequestTokens('10, 4.5', '200')).toBeNull();
    expect(parseRequestTokens('-1', '200')).toBeNull();
  });
});

describe('validateSimulationInput', () => {
  test('valid input returns normalized values', () => {
    const result = validateSimulationInput(base);
    expect(result.valid).toBe(true);
    expect(result.values).toEqual({
      label: 'Demo',
      diskSize: 200,
      initialHead: 53,
      requests: [98, 53],
      direction: 'UP',
    });
  });

  test('rejects out-of-range head and requests', () => {
    expect(validateSimulationInput({ ...base, initialHead: '200' }).errors.initialHead).toBeTruthy();
    expect(validateSimulationInput({ ...base, requests: [10, 200] }).errors.requests).toBeTruthy();
    expect(validateSimulationInput({ ...base, requests: [] }).errors.requests).toBeTruthy();
  });

  test('validates disk size and label', () => {
    expect(validateSimulationInput({ ...base, diskSize: '1' }).errors.diskSize).toBeTruthy();
    expect(validateSimulationInput({ ...base, label: 'x'.repeat(81) }).errors.label).toBeTruthy();
  });

  test('requires a valid direction for C-SCAN', () => {
    expect(
      validateSimulationInput({ ...base, algorithm: 'CSCAN', direction: 'SIDEWAYS' }).errors.direction,
    ).toBeTruthy();
    expect(validateSimulationInput({ ...base, algorithm: 'CSCAN' }).valid).toBe(true);
  });
});
