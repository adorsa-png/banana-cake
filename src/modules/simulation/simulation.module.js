import { SimulationRepository } from './simulation.repository.js';
import { SimulationService } from './simulation.service.js';
import { SimulationController } from './simulation.controller.js';
import { createSimulationRouter } from './simulation.route.js';

export function createSimulationModule({ db, seekRateMsPerCylinder = 1 }) {
  const repository = new SimulationRepository(db);
  const service = new SimulationService({ repository, seekRateMsPerCylinder });
  const controller = new SimulationController({ service });
  return createSimulationRouter({ controller });
}
