import { ALGORITHM } from '../lib/validate.js';

export function DiskConfigForm({ form, errors, onChange }) {
  return (
    <>
      <div className="form-grid">
        <label className="field">
          <span>Disk size (cylinders)</span>
          <input
            type="number"
            min="2"
            max="10000"
            value={form.diskSize}
            aria-invalid={Boolean(errors.diskSize)}
            onChange={(e) => onChange('diskSize', e.target.value)}
          />
          {errors.diskSize && <small className="field-error">{errors.diskSize}</small>}
        </label>

        <label className="field">
          <span>Initial head</span>
          <input
            type="number"
            min="0"
            value={form.initialHead}
            aria-invalid={Boolean(errors.initialHead)}
            onChange={(e) => onChange('initialHead', e.target.value)}
          />
          {errors.initialHead && <small className="field-error">{errors.initialHead}</small>}
        </label>
      </div>

      {form.algorithm === ALGORITHM.CSCAN && (
        <label className="field">
          <span>Direction</span>
          <select
            value={form.direction}
            aria-invalid={Boolean(errors.direction)}
            onChange={(e) => onChange('direction', e.target.value)}
          >
            <option value="UP">Up (toward higher cylinders)</option>
            <option value="DOWN">Down (toward lower cylinders)</option>
          </select>
          {errors.direction && <small className="field-error">{errors.direction}</small>}
        </label>
      )}
    </>
  );
}
