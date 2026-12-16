import { useState } from 'react';
import {
  useDeleteSimulation,
  useSimulation,
  useSimulations,
} from '../hooks/useSimulations.js';
import { ResultMetrics } from '../components/ResultMetrics.jsx';
import { SeekSequenceTable } from '../components/SeekSequenceTable.jsx';
import { HeadMovementChart } from '../components/HeadMovementChart.jsx';
import { formatDate, formatNumber } from '../lib/format.js';

const LIMIT = 20;

export function HistoryPage() {
  const [algorithm, setAlgorithm] = useState('');
  const [offset, setOffset] = useState(0);
  const [selectedId, setSelectedId] = useState(null);

  const listQuery = useSimulations({ algorithm: algorithm || undefined, limit: LIMIT, offset });
  const detailQuery = useSimulation(selectedId);
  const deleteMutation = useDeleteSimulation();

  function handleFilterChange(value) {
    setAlgorithm(value);
    setOffset(0);
    setSelectedId(null);
  }

  function handleDelete(id) {
    deleteMutation.mutate(id, {
      onSuccess: () => {
        if (selectedId === id) setSelectedId(null);
      },
    });
  }

  const items = listQuery.data?.items ?? [];
  const meta = listQuery.data?.meta;
  const detail = detailQuery.data;

  return (
    <div className="page">
      <section className="card">
        <div className="history-head">
          <h2>History</h2>
          <label className="field inline">
            <span>Algorithm</span>
            <select value={algorithm} onChange={(e) => handleFilterChange(e.target.value)}>
              <option value="">All</option>
              <option value="SSTF">SSTF</option>
              <option value="CSCAN">C-SCAN</option>
            </select>
          </label>
        </div>

        {listQuery.isPending && <p className="muted">Loading...</p>}
        {listQuery.isError && <div className="error-box" role="alert">{listQuery.error.message}</div>}
        {listQuery.isSuccess && items.length === 0 && (
          <p className="muted">No saved simulations yet.</p>
        )}

        {items.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Label</th>
                  <th>Algorithm</th>
                  <th>Requests</th>
                  <th>Total movement</th>
                  <th>Created</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className={selectedId === item.id ? 'clickable selected' : 'clickable'}
                    onClick={() => setSelectedId(item.id)}
                  >
                    <td>{item.label || '—'}</td>
                    <td>
                      {item.algorithm}
                      {item.direction ? ` (${item.direction})` : ''}
                    </td>
                    <td>{item.requestCount}</td>
                    <td>{formatNumber(item.totalMovement)}</td>
                    <td>{formatDate(item.createdAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="secondary small"
                        disabled={deleteMutation.isPending}
                        onClick={(event) => {
                          event.stopPropagation();
                          handleDelete(item.id);
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta && meta.total > LIMIT && (
          <div className="pagination">
            <button
              type="button"
              className="secondary"
              disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - LIMIT))}
            >
              Previous
            </button>
            <span className="muted">
              {offset + 1}–{Math.min(offset + LIMIT, meta.total)} of {meta.total}
            </span>
            <button
              type="button"
              className="secondary"
              disabled={offset + LIMIT >= meta.total}
              onClick={() => setOffset(offset + LIMIT)}
            >
              Next
            </button>
          </div>
        )}
        {deleteMutation.isError && (
          <div className="error-box" role="alert">{deleteMutation.error.message}</div>
        )}
      </section>

      {selectedId && (
        <section className="card">
          <div className="history-head">
            <h2>Detail</h2>
            <button type="button" className="secondary small" onClick={() => setSelectedId(null)}>
              Close
            </button>
          </div>
          {detailQuery.isPending && <p className="muted">Loading...</p>}
          {detailQuery.isError && (
            <div className="error-box" role="alert">{detailQuery.error.message}</div>
          )}
          {detail && (
            <>
              <p className="muted">
                {detail.label || 'Untitled'} — {detail.algorithm}
                {detail.direction ? ` (${detail.direction})` : ''}, disk size {detail.diskSize},
                initial head {detail.initialHead}, created {formatDate(detail.createdAt)}
              </p>
              <p className="requests-line">Requests: {detail.requests.join(', ')}</p>
              <ResultMetrics result={detail.result} />
              <HeadMovementChart
                result={detail.result}
                initialHead={detail.initialHead}
                diskSize={detail.diskSize}
              />
              <SeekSequenceTable result={detail.result} />
            </>
          )}
        </section>
      )}
    </div>
  );
}
