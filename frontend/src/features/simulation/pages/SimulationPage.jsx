import { useEffect, useRef, useState } from 'react';
import { DiskConfigForm } from '../components/DiskConfigForm.jsx';
import { RequestQueueInput } from '../components/RequestQueueInput.jsx';
import { AlgorithmToggle } from '../components/AlgorithmToggle.jsx';
import { ResultMetrics } from '../components/ResultMetrics.jsx';
import { SeekSequenceTable } from '../components/SeekSequenceTable.jsx';
import { HeadMovementChart } from '../components/HeadMovementChart.jsx';
import { useCreateSimulation, useCompareSimulations } from '../hooks/useSimulations.js';
import { ALGORITHM, validateSimulationInput } from '../lib/validate.js';
import { formatNumber } from '../lib/format.js';

const INITIAL_FORM = {
  label: '',
  diskSize: '200',
  initialHead: '53',
  direction: 'UP',
  algorithm: ALGORITHM.SSTF,
  requests: [98, 183, 37, 122, 14, 124, 65, 67],
};

function ResultView({ result, diskSize, initialHead, title }) {
  return (
    <section className="result-block">
      {title && <h3>{title}</h3>}
      <ResultMetrics result={result} />
      <div className="result-detail">
        <HeadMovementChart result={result} initialHead={initialHead} diskSize={diskSize} />
        <SeekSequenceTable result={result} />
      </div>
    </section>
  );
}

function ErrorBox({ error }) {
  if (!error) return null;
  return (
    <div className="error-box" role="alert">
      <strong>{error.message}</strong>
      {error.details?.length > 0 && (
        <ul>
          {error.details.map((detail, index) => (
            <li key={index}>
              {detail.path}: {detail.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SimulationPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [compared, setCompared] = useState(null);
  const resultsRef = useRef(null);
  const createMutation = useCreateSimulation();
  const compareMutation = useCompareSimulations();
  const busy = createMutation.isPending || compareMutation.isPending;

  useEffect(() => {
    if (result || compared) {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [result, compared]);

  function handleChange(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function validate() {
    const { valid, errors: nextErrors, values } = validateSimulationInput(form);
    setErrors(nextErrors);
    return valid ? values : null;
  }

  function handleSubmit(event) {
    event.preventDefault();
    const values = validate();
    if (!values) return;

    const { direction, ...base } = values;
    const body = {
      ...base,
      algorithm: form.algorithm,
      ...(form.algorithm === ALGORITHM.CSCAN ? { direction } : {}),
    };

    createMutation.mutate(body, {
      onSuccess: (entity) => {
        setResult(entity);
        setCompared(null);
      },
    });
  }

  function handleCompare() {
    const values = validate();
    if (!values) return;
    compareMutation.mutate(values, {
      onSuccess: (data) => {
        setCompared(data);
        setResult(null);
      },
    });
  }

  const compareError = compareMutation.error;
  const createError = createMutation.error;

  return (
    <div className="page">
      <section className="card">
        <h2>Configure simulation</h2>
        <form className="config-form" onSubmit={handleSubmit}>
          <div className="config-col">
            <div className="field">
              <span>Algorithm</span>
              <AlgorithmToggle value={form.algorithm} onChange={(value) => handleChange('algorithm', value)} />
            </div>
            <DiskConfigForm form={form} errors={errors} onChange={handleChange} />
            <label className="field">
              <span>Label (optional)</span>
              <input
                type="text"
                value={form.label}
                maxLength={80}
                placeholder="e.g. Lecture example"
                onChange={(e) => handleChange('label', e.target.value)}
              />
              {errors.label && <small className="field-error">{errors.label}</small>}
            </label>
          </div>
          <div className="config-col">
            <RequestQueueInput
              requests={form.requests}
              diskSize={form.diskSize}
              error={errors.requests}
              onChange={(requests) => handleChange('requests', requests)}
            />
            <div className="actions">
              <button type="submit" disabled={busy}>
                {createMutation.isPending ? 'Running...' : 'Run simulation'}
              </button>
              <button type="button" className="secondary" disabled={busy} onClick={handleCompare}>
                {compareMutation.isPending ? 'Comparing...' : 'Compare both'}
              </button>
              <small className="hint">Compare runs both algorithms without saving to history.</small>
            </div>
          </div>
        </form>
        <ErrorBox error={createError} />
        <ErrorBox error={compareError} />
      </section>

      <div ref={resultsRef} className="result-anchor">
        {result && (
          <section className="card">
            <div className="result-head">
              <h2>
                {result.label || 'Result'} — {result.algorithm}
                {result.direction ? ` (${result.direction})` : ''}
              </h2>
              <span className="status-pill saved">Saved to history</span>
            </div>
            <p className="muted">
              Disk size {result.diskSize}, initial head {result.initialHead}, requests:{' '}
              {result.requests.join(', ')}
            </p>
            <ResultView
              result={result.result}
              diskSize={result.diskSize}
              initialHead={result.initialHead}
            />
          </section>
        )}

        {compared && (
          <section className="card">
            <div className="result-head">
              <h2>Comparison</h2>
              <span className="status-pill unsaved">Not saved</span>
            </div>
            <p className="delta-summary">
              C-SCAN vs SSTF: total movement{' '}
              <strong>
                {compared.delta.totalMovement >= 0 ? '+' : ''}
                {formatNumber(compared.delta.totalMovement)}
              </strong>
              , average seek{' '}
              <strong>
                {compared.delta.averageSeek >= 0 ? '+' : ''}
                {formatNumber(compared.delta.averageSeek)}
              </strong>
            </p>
            <div className="compare-grid">
              <ResultView
                title="SSTF"
                result={compared.sstf}
                diskSize={compared.diskSize}
                initialHead={compared.initialHead}
              />
              <ResultView
                title={`C-SCAN (${compared.cscanDirection})`}
                result={compared.cscan}
                diskSize={compared.diskSize}
                initialHead={compared.initialHead}
              />
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
