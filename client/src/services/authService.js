import { api } from './api.js';

export const authService = {
  register: async (payload) => (await api.post('/auth/register', payload)).data.data.user,
  login: async (payload) => (await api.post('/auth/login', payload)).data.data.user,
  logout: async () => { await api.post('/auth/logout'); },
  me: async () => (await api.get('/auth/me')).data.data.user,
};
