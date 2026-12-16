import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createSimulation,
  compareSimulations,
  deleteSimulation,
  getSimulation,
  listSimulations,
} from '../../../api/simulation.api.js';

export function useSimulations(params) {
  return useQuery({
    queryKey: ['simulations', params],
    queryFn: () => listSimulations(params),
  });
}

export function useSimulation(id) {
  return useQuery({
    queryKey: ['simulation', id],
    queryFn: () => getSimulation(id),
    enabled: Boolean(id),
  });
}

export function useCreateSimulation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSimulation,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['simulations'] }),
  });
}

export function useCompareSimulations() {
  return useMutation({ mutationFn: compareSimulations });
}

export function useDeleteSimulation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteSimulation,
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: ['simulation', id] });
      queryClient.invalidateQueries({ queryKey: ['simulations'] });
    },
  });
}
