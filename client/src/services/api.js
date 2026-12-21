import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true, // auth lives in an HttpOnly cookie; JS never sees the token
  headers: { 'X-Requested-With': 'XMLHttpRequest' },
  timeout: 20000,
});

const AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/me', '/auth/logout'];

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const body = error.response?.data?.error;
    error.userMessage = body?.message || (error.response ? 'Something went wrong. Please try again.' : 'Cannot reach the server. Check your connection and try again.');
    error.fieldErrors = Object.fromEntries((body?.details || []).filter((d) => d.field).map((d) => [d.field, d.message]));
    if (error.response?.status === 401 && !AUTH_PATHS.some((p) => error.config?.url?.startsWith(p))) {
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    return Promise.reject(error);
  },
);
