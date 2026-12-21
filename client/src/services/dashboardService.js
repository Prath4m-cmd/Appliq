import { api } from './api.js';

export const dashboardService = {
  stats: async () => (await api.get('/dashboard/stats')).data.data,
  recent: async () => (await api.get('/dashboard/recent')).data.data,
};
