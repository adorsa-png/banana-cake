import { useState } from 'react';
import { parseInteger } from '../lib/validate.js';

export function RequestQueueInput({ requests, diskSize, error, onChange }) {
  const [value, setValue] = useState('');
  const [inputError, setInputError] = useState('');

  function addRequest(event) {
    event.preventDefault();
    const cylinder = parseInteger(value);
    const max = parseInteger(diskSize);
    const maxValid = max !== null && max >= 2;

    if (cylinder === null || cylinder < 0 || (maxValid && cylinder > max - 1)) {
      setInputError(
        maxValid
          ? `Enter an integer between 0 and ${max - 1}.`
          : 'Enter a non-negative integer cylinder.',
      );
      return;
    }

    onChange([...requests, cylinder]);
    setValue('');
    setInputError('');
  }

  return (
    <div className="queue-input">
      <form className="queue-add" onSubmit={addRequest}>
        <label className="field">
          <span>Add request cylinder</span>
          <input
            type="number"
            min="0"
            value={value}
            placeholder="e.g. 98"
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
        <button type="submit">Add</button>
        <button
          type="button"
          className="secondary"
          disabled={requests.length === 0}
          onClick={() => onChange([])}
        >
          Clear
        </button>
      </form>
      {(inputError || error) && <small className="field-error">{inputError || error}</small>}

      <div className="chips" aria-label="Request queue">
        {requests.length === 0 && <span className="muted">No requests queued yet.</span>}
        {requests.map((request, index) => (
          <span className="chip" key={index}>
            {request}
            <button
              type="button"
              aria-label={`Remove request ${request}`}
              onClick={() => onChange(requests.filter((_, i) => i !== index))}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <small className="muted">{requests.length} request(s) queued (duplicates count separately).</small>
    </div>
  );
}
