export function deriveMetrics(steps, { requestCount, seekRateMsPerCylinder = 1 }) {
  let totalMovement = 0;
  let serviceMovement = 0;
  let returnMovement = 0;

  for (const step of steps) {
    totalMovement += step.distance;
    if (step.type === 'return') returnMovement += step.distance;
    else serviceMovement += step.distance;
  }

  return {
    totalMovement,
    serviceMovement,
    returnMovement,
    averageSeek: requestCount > 0 ? totalMovement / requestCount : 0,
    estimatedSeekTimeMs: totalMovement * seekRateMsPerCylinder,
  };
}
