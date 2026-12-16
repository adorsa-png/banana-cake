import { deriveMetrics } from './metrics.js';

function addStep(steps, state, to, type) {
  const distance = Math.abs(state.head - to);
  state.cumulative += distance;
  steps.push({
    order: steps.length + 1,
    from: state.head,
    to,
    distance,
    cumulative: state.cumulative,
    type,
  });
  state.head = to;
}

export function runCscan({ diskSize, initialHead, requests, direction, seekRateMsPerCylinder = 1 }) {
  if (direction !== 'UP' && direction !== 'DOWN') {
    throw new Error('C-SCAN requires direction UP or DOWN');
  }

  const goingUp = direction === 'UP';
  const ordered = [...requests].sort((a, b) => (goingUp ? a - b : b - a));
  const ahead = ordered.filter((r) => (goingUp ? r >= initialHead : r <= initialHead));
  const behind = ordered.filter((r) => (goingUp ? r < initialHead : r > initialHead));
  const sweepEnd = goingUp ? diskSize - 1 : 0;
  const wrapTo = goingUp ? 0 : diskSize - 1;

  const steps = [];
  const serviceOrder = [];
  const state = { head: initialHead, cumulative: 0 };

  const serviceRequest = (cylinder) => {
    addStep(steps, state, cylinder, 'service');
    serviceOrder.push(cylinder);
  };

  for (const r of ahead) serviceRequest(r);

  if (behind.length > 0) {
    // Travel to the end of the disk (counted as service movement), then wrap.
    addStep(steps, state, sweepEnd, 'service');
    addStep(steps, state, wrapTo, 'return');
    for (const r of behind) serviceRequest(r);
  }

  return {
    serviceOrder,
    steps,
    metrics: deriveMetrics(steps, {
      requestCount: requests.length,
      seekRateMsPerCylinder,
    }),
  };
}
