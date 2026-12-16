import { formatNumber } from '../lib/format.js';

export function ResultMetrics({ result }) {
  const metrics = result.metrics;
  const items = [
    ['Total movement', formatNumber(metrics.totalMovement)],
    ['Service movement', formatNumber(metrics.serviceMovement)],
    ['Return movement', formatNumber(metrics.returnMovement)],
    ['Average seek', formatNumber(metrics.averageSeek)],
    ['Estimated seek time', `${formatNumber(metrics.estimatedSeekTimeMs)} ms`],
  ];

  return (
    <dl className="metrics">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
