
import { api } from './api.js';

export const authService = {
  // Send the first verification OTP.
  sendOTP: async (payload) =>
    (await api.post('/auth/send-otp', payload)).data.data,

  // Verify the OTP entered by the user.
  verifyOTP: async (payload) =>
    (await api.post('/auth/verify-otp', payload)).data.data,

  // Resend the verification OTP.
  resendOTP: async (payload) =>
    (await api.post('/auth/resend-otp', payload)).data.data,

  // Create the permanent account after email verification.
  register: async (payload) =>
    (await api.post('/auth/register', payload)).data.data.user,

  login: async (payload) =>
    (await api.post('/auth/login', payload)).data.data.user,

  logout: async () => {
    await api.post('/auth/logout');
  },

  me: async () =>
    (await api.get('/auth/me')).data.data.user,
};
