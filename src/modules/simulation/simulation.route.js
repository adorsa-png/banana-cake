import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import {
  createSimulationSchema,
  compareSimulationSchema,
  listSimulationsQuerySchema,
  simulationIdParamSchema,
} from './simulation.entity.js';

export function createSimulationRouter({ controller }) {
  const router = Router();

  router.post('/', validate(createSimulationSchema, 'body', 'Invalid simulation input'), controller.create);
  router.get('/', validate(listSimulationsQuerySchema, 'query', 'Invalid query parameters'), controller.list);
  router.post('/compare', validate(compareSimulationSchema, 'body', 'Invalid simulation input'), controller.compare);
  router.get('/:id', validate(simulationIdParamSchema, 'params', 'Invalid simulation id'), controller.getById);
  router.delete('/:id', validate(simulationIdParamSchema, 'params', 'Invalid simulation id'), controller.remove);

  return router;
}
