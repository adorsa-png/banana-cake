import { useState } from 'react';

function stepTicks(count, maxTicks = 8) {
  if (count <= maxTicks) return Array.from({ length: count }, (_, i) => i + 1);
  const ticks = new Set([1, count]);
  const stride = (count - 1) / (maxTicks - 1);
  for (let i = 1; i < maxTicks - 1; i += 1) ticks.add(Math.round(1 + i * stride));
  return [...ticks].sort((a, b) => a - b);
}

export function cylinderTicks(diskSize) {
  const max = diskSize - 1;
  const rough = max / 5;
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(rough, 1)));
  const step = [1, 2, 5, 10]
    .map((multiplier) => multiplier * magnitude)
    .find((value) => value >= rough);
  const ticks = [];
  for (let value = 0; value <= max; value += step) ticks.push(value);

  const gap = max - ticks.at(-1);
  if (gap >= step * 0.4) ticks.push(max);
  else if (gap > 0) ticks[ticks.length - 1] = max;
  return ticks;
}

export function HeadMovementChart({ result, initialHead, diskSize }) {
  const [hoveredOrder, setHoveredOrder] = useState(null);
  const steps = result.steps;
  if (!steps.length) return null;

  const width = 720;
  const height = 360;
  const pad = { top: 32, right: 24, bottom: 42, left: 58 };
  const plotWidth = width - pad.left - pad.right;
  const plotHeight = height - pad.top - pad.bottom;
  const plotBottom = height - pad.bottom;
  const maxStep = Math.max(steps.length, 1);

  const x = (index) => pad.left + (index / maxStep) * plotWidth;
  const y = (cylinder) => pad.top + (1 - cylinder / (diskSize - 1)) * plotHeight;

  const points = [{ cylinder: initialHead }, ...steps.map((step) => ({ cylinder: step.to }))];
  const yTicks = cylinderTicks(diskSize);
  const xTicks = stepTicks(steps.length);
  const hasReturn = steps.some((step) => step.type === 'return');
  const showAllLabels = points.length <= 25;

  const hoveredStep = steps.find((step) => step.order === hoveredOrder) ?? null;

  function labelY(pointY, index) {
    const preferBelow = index % 2 === 1;
    if (preferBelow && pointY + 17 > plotBottom) return pointY - 10;
    if (preferBelow) return pointY + 16;
    if (pointY - 11 < pad.top) return pointY + 16;
    return pointY - 10;
  }

  return (
    <div className="chart-wrap">
      <svg
        className="chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Head movement chart: ${steps.length} steps, initial head ${initialHead}`}
      >
        <rect
          className="plot-bg"
          x={pad.left}
          y={pad.top}
          width={plotWidth}
          height={plotHeight}
          rx="6"
        />

        {yTicks.map((tick) => (
          <g key={`y-${tick}`}>
            <line
              className="grid-line"
              x1={pad.left}
              x2={width - pad.right}
              y1={y(tick)}
              y2={y(tick)}
            />
            <text className="axis-label" x={pad.left - 10} y={y(tick) + 4} textAnchor="end">
              {tick}
            </text>
          </g>
        ))}

        {xTicks.map((tick) => (
          <g key={`x-${tick}`}>
            <line
              className="grid-line vertical"
              x1={x(tick)}
              x2={x(tick)}
              y1={pad.top}
              y2={plotBottom}
            />
            <text className="axis-label" x={x(tick)} y={plotBottom + 18} textAnchor="middle">
              {tick}
            </text>
          </g>
        ))}

        {steps.map((step, index) => (
          <g
            key={step.order}
            className="move-segment"
            onMouseEnter={() => setHoveredOrder(step.order)}
            onMouseLeave={() => setHoveredOrder(null)}
          >
            <title>
              Step {step.order}: {step.from} → {step.to} (distance {step.distance}, cumulative{' '}
              {step.cumulative}){step.type === 'return' ? ' — return jump' : ''}
            </title>
            <line
              className={step.type === 'return' ? 'move-line return' : 'move-line'}
              x1={x(index)}
              y1={y(step.from)}
              x2={x(index + 1)}
              y2={y(step.to)}
            />
          </g>
        ))}

        <circle className="start-ring" cx={x(0)} cy={y(initialHead)} r="8" />
        {points.map((point, index) => {
          const step = index > 0 ? steps[index - 1] : null;
          const pointY = y(point.cylinder);
          return (
            <g key={index}>
              <circle
                className={index === 0 ? 'point start' : 'point'}
                cx={x(index)}
                cy={pointY}
                r={index === 0 ? 5 : 3.5}
                onMouseEnter={() => setHoveredOrder(step?.order ?? -1)}
                onMouseLeave={() => setHoveredOrder(null)}
              >
                <title>
                  {index === 0
                    ? `Initial head: ${initialHead}`
                    : `Step ${step.order}: reached cylinder ${point.cylinder}`}
                </title>
              </circle>
              {(showAllLabels || index === 0 || index === points.length - 1) && (
                <text
                  className="point-value"
                  x={x(index)}
                  y={labelY(pointY, index)}
                  textAnchor="middle"
                >
                  {point.cylinder}
                </text>
              )}
            </g>
          );
        })}

        <text
          className="axis-title"
          x={16}
          y={pad.top + plotHeight / 2}
          textAnchor="middle"
          transform={`rotate(-90 16 ${pad.top + plotHeight / 2})`}
        >
          Cylinder
        </text>
        <text
          className="axis-title"
          x={pad.left + plotWidth / 2}
          y={height - 6}
          textAnchor="middle"
        >
          Step
        </text>
      </svg>

      <div className="chart-readout" aria-live="polite">
        {hoveredOrder === -1 ? (
          <span>
            <strong>Start</strong> initial head at cylinder {initialHead}
          </span>
        ) : hoveredStep ? (
          <span>
            <strong>Step {hoveredStep.order}</strong> {hoveredStep.from} → {hoveredStep.to} · distance{' '}
            {hoveredStep.distance} · cumulative {hoveredStep.cumulative}
            {hoveredStep.type === 'return' ? ' · return jump' : ''}
          </span>
        ) : (
          <span className="muted">
            Hover a point or segment for exact values · initial head {initialHead}
          </span>
        )}
      </div>

      <div className="chart-legend">
        <span>
          <i className="legend-dot start" /> initial head
        </span>
        <span>
          <i className="legend-line" /> service move
        </span>
        {hasReturn && (
          <span>
            <i className="legend-line return" /> return jump (not serviced)
          </span>
        )}
      </div>
    </div>
  );
}
