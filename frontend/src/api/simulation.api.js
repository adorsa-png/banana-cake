import { apiRequest } from './client.js';

export function createSimulation(body) {
  return apiRequest('/api/v1/simulations', { method: 'POST', body }).then((payload) => payload.data);
}

export function listSimulations({ algorithm, limit = 20, offset = 0 } = {}) {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  if (algorithm) params.set('algorithm', algorithm);
  return apiRequest(`/api/v1/simulations?${params}`).then((payload) => ({
    items: payload.data,
    meta: payload.meta,
  }));
}

export function getSimulation(id) {
  return apiRequest(`/api/v1/simulations/${id}`).then((payload) => payload.data);
}

export function deleteSimulation(id) {
  return apiRequest(`/api/v1/simulations/${id}`, { method: 'DELETE' });
}

export function compareSimulations(body) {
  return apiRequest('/api/v1/simulations/compare', { method: 'POST', body }).then((payload) => payload.data);
}
