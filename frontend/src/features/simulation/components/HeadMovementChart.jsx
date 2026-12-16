export function HeadMovementChart({ result, initialHead, diskSize }) {
  const steps = result.steps;
  if (!steps.length) return null;

  const width = 640;
  const height = 320;
  const pad = { top: 20, right: 20, bottom: 32, left: 52 };
  const plotWidth = width - pad.left - pad.right;
  const plotHeight = height - pad.top - pad.bottom;
  const maxStep = Math.max(steps.length, 1);

  const x = (index) => pad.left + (index / maxStep) * plotWidth;
  const y = (cylinder) => pad.top + (1 - cylinder / (diskSize - 1)) * plotHeight;

  const points = [{ cylinder: initialHead }, ...steps.map((step) => ({ cylinder: step.to }))];
  const yTicks = [0, Math.floor((diskSize - 1) / 2), diskSize - 1];

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Head movement across service steps"
    >
      {yTicks.map((tick) => (
        <g key={tick}>
          <line
            className="grid-line"
            x1={pad.left}
            x2={width - pad.right}
            y1={y(tick)}
            y2={y(tick)}
          />
          <text className="axis-label" x={pad.left - 8} y={y(tick) + 4} textAnchor="end">
            {tick}
          </text>
        </g>
      ))}

      {steps.map((step, index) => (
        <line
          key={step.order}
          className={step.type === 'return' ? 'move-line return' : 'move-line'}
          x1={x(index)}
          y1={y(step.from)}
          x2={x(index + 1)}
          y2={y(step.to)}
        />
      ))}

      {points.map((point, index) => (
        <circle key={index} className="point" cx={x(index)} cy={y(point.cylinder)} r="3.5" />
      ))}

      <text className="axis-label" x={width / 2} y={height - 6} textAnchor="middle">
        Step order
      </text>
      <text className="axis-label" x={14} y={height / 2} textAnchor="middle" transform={`rotate(-90 14 ${height / 2})`}>
        Cylinder
      </text>
    </svg>
  );
}
