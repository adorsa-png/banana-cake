import { useEffect, useRef, useState } from 'react';
import { parseInteger, parseRequestTokens } from '../lib/validate.js';

export function RequestQueueInput({ requests, diskSize, error, onChange }) {
  const [value, setValue] = useState('');
  const [inputError, setInputError] = useState('');
  const inputRef = useRef(null);

  // A stale range message must not survive a disk size change.
  useEffect(() => setInputError(''), [diskSize]);

  function addRequests() {
    if (!value.trim()) return;
    const cylinders = parseRequestTokens(value, diskSize);
    if (!cylinders) {
      const max = parseInteger(diskSize);
      setInputError(
        max !== null && max >= 2
          ? `Enter one or more integers between 0 and ${max - 1}, separated by commas or spaces.`
          : 'Enter non-negative integer cylinders, separated by commas or spaces.',
      );
      return;
    }

    onChange([...requests, ...cylinders]);
    setValue('');
    setInputError('');
    inputRef.current?.focus();
  }

  return (
    <div className="queue-input">
      <div className="queue-add">
        <label className="field">
          <span>Add cylinders</span>
          <input
            ref={inputRef}
            type="text"
            value={value}
            placeholder="e.g. 98, 183, 37"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(inputError || error)}
            onChange={(e) => {
              setValue(e.target.value);
              setInputError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addRequests();
              }
            }}
          />
        </label>
        <button type="button" className="secondary" onClick={addRequests}>
          Add
        </button>
      </div>
      {(inputError || error) && (
        <small className="field-error" role="alert">
          {inputError || error}
        </small>
      )}

      <div className="queue-foot">
        <span className="queue-count">{requests.length} queued</span>
        <button type="button" className="link" disabled={requests.length === 0} onClick={() => onChange([])}>
          Clear all
        </button>
      </div>

      <ul className="chips" aria-label="Request queue">
        {requests.length === 0 && <li className="queue-empty">No requests yet.</li>}
        {requests.map((request, index) => (
          <li className="chip" key={index}>
            {request}
            <button
              type="button"
              aria-label={`Remove request ${request}`}
              onClick={() => onChange(requests.filter((_, i) => i !== index))}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
