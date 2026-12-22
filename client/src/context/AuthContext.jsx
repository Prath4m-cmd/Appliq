
import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { authService } from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    authService
      .me()
      .then((u) => active && setUser(u))
      .catch(() => {})
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      queryClient.clear();
    };

    window.addEventListener('auth:unauthorized', onUnauthorized);

    return () => {
      window.removeEventListener('auth:unauthorized', onUnauthorized);
    };
  }, [queryClient]);

  const login = useCallback(async (creds) => {
    const u = await authService.login(creds);
    queryClient.clear();
    setUser(u);
    return u;
  }, [queryClient]);

  // OTP operations do not create or authenticate a user.
  const sendOTP = useCallback(async (data) => {
    return await authService.sendOTP(data);
  }, []);

  const verifyOTP = useCallback(async (data) => {
    return await authService.verifyOTP(data);
  }, []);

  const resendOTP = useCallback(async (data) => {
    return await authService.resendOTP(data);
  }, []);

  // Account creation does not automatically log the user in.
  const register = useCallback(async (data) => {
    return await authService.register(data);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      queryClient.clear();
    }
  }, [queryClient]);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      sendOTP,
      verifyOTP,
      resendOTP,
      logout,
    }),
    [
      user,
      loading,
      login,
      register,
      sendOTP,
      verifyOTP,
      resendOTP,
      logout,
    ],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
