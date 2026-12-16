import { deriveMetrics } from './metrics.js';

export function runSstf({ initialHead, requests, seekRateMsPerCylinder = 1 }) {
  const pending = [...requests];
  const steps = [];
  const serviceOrder = [];
  let head = initialHead;
  let cumulative = 0;

  while (pending.length > 0) {
    let bestIndex = 0;
    let bestDistance = Math.abs(head - pending[0]);

    for (let i = 1; i < pending.length; i += 1) {
      const distance = Math.abs(head - pending[i]);
      // Tie-break: smaller cylinder first for deterministic results.
      if (distance < bestDistance || (distance === bestDistance && pending[i] < pending[bestIndex])) {
        bestIndex = i;
        bestDistance = distance;
      }
    }

    const target = pending[bestIndex];
    pending.splice(bestIndex, 1);

    cumulative += bestDistance;
    steps.push({
      order: steps.length + 1,
      from: head,
      to: target,
      distance: bestDistance,
      cumulative,
      type: 'service',
    });
    serviceOrder.push(target);
    head = target;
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
