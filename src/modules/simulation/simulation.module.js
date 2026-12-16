import { createSimulationRepository } from './simulation.repository.js';
import { createSimulationService } from './simulation.service.js';
import { createSimulationController } from './simulation.controller.js';
import { createSimulationRouter } from './simulation.route.js';

export function createSimulationModule({ db, seekRateMsPerCylinder = 1 }) {
  const repository = createSimulationRepository(db);
  const service = createSimulationService({ repository, seekRateMsPerCylinder });
  const controller = createSimulationController({ service });
  return createSimulationRouter({ controller });
}
