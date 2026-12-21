import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { applicationService } from '../services/applicationService.js';
import { dashboardService } from '../services/dashboardService.js';

export const useApplications = (params) =>
  useQuery({ queryKey: ['applications', 'list', params], queryFn: () => applicationService.list(params), placeholderData: keepPreviousData });

export const useApplication = (id) =>
  useQuery({ queryKey: ['applications', 'detail', id], queryFn: () => applicationService.get(id), enabled: !!id });

export const useApplicationEvents = (id) =>
  useQuery({ queryKey: ['applications', 'events', id], queryFn: () => applicationService.events(id), enabled: !!id });

export const useDashboardStats = () => useQuery({ queryKey: ['dashboard', 'stats'], queryFn: dashboardService.stats });
export const useDashboardRecent = () => useQuery({ queryKey: ['dashboard', 'recent'], queryFn: dashboardService.recent });

// Any write refreshes lists, details, timelines and dashboard numbers.
function useRefreshAll() {
  const qc = useQueryClient();
  return () => Promise.all([qc.invalidateQueries({ queryKey: ['applications'] }), qc.invalidateQueries({ queryKey: ['dashboard'] })]);
}

export const useCreateApplication = () => {
  const refresh = useRefreshAll();
  return useMutation({ mutationFn: applicationService.create, onSuccess: refresh });
};
export const useUpdateApplication = () => {
  const refresh = useRefreshAll();
  return useMutation({ mutationFn: applicationService.update, onSuccess: refresh });
};
export const useDeleteApplication = () => {
  const qc = useQueryClient();
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: applicationService.remove,
    onSuccess: (_d, id) => { qc.removeQueries({ queryKey: ['applications', 'detail', id] }); return refresh(); },
  });
};
