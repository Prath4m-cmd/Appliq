import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the session from the HttpOnly cookie on first load.
  useEffect(() => {
    let active = true;
    authService
      .me()
      .then((u) => active && setUser(u))
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  // Any API call that returns 401 (expired session) signs the user out.
  useEffect(() => {
    const onUnauthorized = () => { setUser(null); queryClient.clear(); };
    window.addEventListener('auth:unauthorized', onUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized);
  }, [queryClient]);

  const login = useCallback(async (creds) => { const u = await authService.login(creds); queryClient.clear(); setUser(u); return u; }, [queryClient]);
  const register = useCallback(async (data) => { const u = await authService.register(data); queryClient.clear(); setUser(u); return u; }, [queryClient]);
  const logout = useCallback(async () => {
    try { await authService.logout(); } finally { setUser(null); queryClient.clear(); }
  }, [queryClient]);

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
