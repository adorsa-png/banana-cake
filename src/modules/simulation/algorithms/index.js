import { ALGORITHM } from '../simulation.entity.js';
import { runSstf } from './sstf.js';
import { runCscan } from './cscan.js';

export function runAlgorithm(algorithm, input) {
  switch (algorithm) {
    case ALGORITHM.SSTF:
      return runSstf(input);
    case ALGORITHM.CSCAN:
      return runCscan(input);
    default:
      throw new Error(`Unsupported algorithm: ${algorithm}`);
  }
}

export { runSstf, runCscan };
