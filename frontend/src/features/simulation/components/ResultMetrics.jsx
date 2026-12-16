import { formatNumber } from '../lib/format.js';

export function ResultMetrics({ result }) {
  const metrics = result.metrics;
  const items = [
    ['total', 'Total movement', formatNumber(metrics.totalMovement)],
    ['service', 'Service movement', formatNumber(metrics.serviceMovement)],
    ['return', 'Return movement', formatNumber(metrics.returnMovement)],
    ['average', 'Average seek', formatNumber(metrics.averageSeek)],
    ['time', 'Estimated seek time', `${formatNumber(metrics.estimatedSeekTimeMs)} ms`],
  ];

  return (
    <dl className="metrics">
      {items.map(([id, label, value]) => (
        <div key={id} className={`metric-card metric-${id}`}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
