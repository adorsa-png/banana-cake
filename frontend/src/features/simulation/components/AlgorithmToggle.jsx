import { ALGORITHM } from '../lib/validate.js';

export function AlgorithmToggle({ value, onChange }) {
  return (
    <div className="toggle-row" role="group" aria-label="Algorithm">
      {[ALGORITHM.SSTF, ALGORITHM.CSCAN].map((algorithm) => (
        <button
          key={algorithm}
          type="button"
          className={value === algorithm ? 'toggle active' : 'toggle'}
          aria-pressed={value === algorithm}
          onClick={() => onChange(algorithm)}
        >
          {algorithm === ALGORITHM.SSTF ? 'SSTF' : 'C-SCAN'}
        </button>
      ))}
    </div>
  );
}
