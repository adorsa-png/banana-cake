import { Router } from 'express';
import { createSimulationModule } from '../modules/simulation/simulation.module.js';

export function createRoutes({ db, seekRateMsPerCylinder = 1 }) {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  router.use('/simulations', createSimulationModule({ db, seekRateMsPerCylinder }));

  return router;
}
