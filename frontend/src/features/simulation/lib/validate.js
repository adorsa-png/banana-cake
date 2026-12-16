export const ALGORITHM = Object.freeze({ SSTF: 'SSTF', CSCAN: 'CSCAN' });
export const DIRECTION = Object.freeze({ UP: 'UP', DOWN: 'DOWN' });

export function parseInteger(value) {
  const text = String(value ?? '').trim();
  if (!/^-?\d+$/.test(text)) return null;
  return Number(text);
}

// Accepts one or many cylinders separated by commas/whitespace; returns null if any token is invalid.
export function parseRequestTokens(text, diskSize) {
  const tokens = String(text ?? '')
    .split(/[\s,]+/)
    .filter(Boolean);
  if (tokens.length === 0) return null;

  const max = parseInteger(diskSize);
  const maxValid = max !== null && max >= 2;
  const cylinders = [];

  for (const token of tokens) {
    const cylinder = parseInteger(token);
    if (cylinder === null || cylinder < 0 || (maxValid && cylinder > max - 1)) return null;
    cylinders.push(cylinder);
  }
  return cylinders;
}

export function validateSimulationInput(form) {
  const errors = {};

  const label = String(form.label ?? '').trim();
  if (label.length > 80) {
    errors.label = 'Label must be at most 80 characters.';
  }

  const diskSize = parseInteger(form.diskSize);
  if (diskSize === null || diskSize < 2 || diskSize > 10_000) {
    errors.diskSize = 'Disk size must be an integer between 2 and 10000.';
  }

  const initialHead = parseInteger(form.initialHead);
  if (
    initialHead === null ||
    initialHead < 0 ||
    (diskSize !== null && diskSize >= 2 && initialHead > diskSize - 1)
  ) {
    errors.initialHead = 'Initial head must be an integer between 0 and disk size - 1.';
  }

  const requests = form.requests;
  if (!Array.isArray(requests) || requests.length < 1 || requests.length > 1_000) {
    errors.requests = 'Add between 1 and 1000 requests.';
  } else if (
    requests.some(
      (request) =>
        !Number.isInteger(request) ||
        request < 0 ||
        (diskSize !== null && diskSize >= 2 && request > diskSize - 1),
    )
  ) {
    errors.requests = 'Every request must be an integer between 0 and disk size - 1.';
  }

  if (form.algorithm === ALGORITHM.CSCAN && !['UP', 'DOWN'].includes(form.direction)) {
    errors.direction = 'Direction must be UP or DOWN for C-SCAN.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values: {
      label: label || undefined,
      diskSize,
      initialHead,
      requests: Array.isArray(requests) ? [...requests] : [],
      direction: form.direction,
    },
  };
}
