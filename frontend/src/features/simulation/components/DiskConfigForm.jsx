export function DiskConfigForm({ form, errors, onChange }) {
  return (
    <div className="form-grid">
      <label className="field">
        <span>Label (optional)</span>
        <input
          type="text"
          value={form.label}
          maxLength={80}
          placeholder="e.g. Lecture example"
          onChange={(e) => onChange('label', e.target.value)}
        />
        {errors.label && <small className="field-error">{errors.label}</small>}
      </label>

      <label className="field">
        <span>Disk size (cylinders)</span>
        <input
          type="number"
          min="2"
          max="10000"
          value={form.diskSize}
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
          onChange={(e) => onChange('initialHead', e.target.value)}
        />
        {errors.initialHead && <small className="field-error">{errors.initialHead}</small>}
      </label>

      <label className="field">
        <span>Direction (C-SCAN)</span>
        <select value={form.direction} onChange={(e) => onChange('direction', e.target.value)}>
          <option value="UP">UP (toward higher cylinders)</option>
          <option value="DOWN">DOWN (toward lower cylinders)</option>
        </select>
        {errors.direction && <small className="field-error">{errors.direction}</small>}
      </label>
    </div>
  );
}
