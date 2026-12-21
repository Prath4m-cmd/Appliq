import { api } from './api.js';

const clean = (params = {}) =>
  Object.fromEntries(
    Object.entries(params)
      .filter(([, v]) => v !== '' && v != null && !(Array.isArray(v) && v.length === 0))
      .map(([k, v]) => [k, Array.isArray(v) ? v.join(',') : v]),
  );

export const applicationService = {
  list: async (params) => {
    const res = await api.get('/applications', { params: clean(params) });
    return { items: res.data.data, pagination: res.data.pagination };
  },
  get: async (id) => (await api.get(`/applications/${id}`)).data.data.application,
  create: async (data) => (await api.post('/applications', data)).data.data.application,
  update: async ({ id, data }) => (await api.put(`/applications/${id}`, data)).data.data.application,
  remove: async (id) => { await api.delete(`/applications/${id}`); },
  events: async (id) => (await api.get(`/applications/${id}/events`)).data.data.events,
};
