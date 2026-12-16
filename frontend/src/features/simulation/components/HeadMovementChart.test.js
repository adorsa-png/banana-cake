import { describe, expect, test } from 'vitest';
import { cylinderTicks } from './HeadMovementChart.jsx';

describe('cylinderTicks', () => {
  test('uses round intervals and keeps the top cylinder', () => {
    expect(cylinderTicks(200)).toEqual([0, 50, 100, 150, 199]);
    expect(cylinderTicks(100)).toEqual([0, 20, 40, 60, 80, 99]);
    expect(cylinderTicks(10)).toEqual([0, 2, 4, 6, 8, 9]);
  });
});
