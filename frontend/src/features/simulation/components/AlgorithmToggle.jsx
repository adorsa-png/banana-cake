import { ALGORITHM } from '../lib/validate.js';

const OPTIONS = [
  {
    value: ALGORITHM.SSTF,
    name: 'SSTF',
    fullName: 'Shortest Seek Time First',
  },
  {
    value: ALGORITHM.CSCAN,
    name: 'C-SCAN',
    fullName: 'Circular SCAN',
  },
];

export function AlgorithmToggle({ value, onChange }) {
  return (
    <div className="algorithm-grid" role="group" aria-label="Algorithm">
      {OPTIONS.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            className={active ? 'algorithm-card active' : 'algorithm-card'}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
          >
            <span className="algorithm-name">{option.name}</span>
            <span className="algorithm-desc">{option.fullName}</span>
          </button>
        );
      })}
    </div>
  );
}
