import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { api, isApiConfigured } from '@/lib/api';

const AuthContext = createContext(null);

/**
 * Who is signed in, according to the server.
 *
 * There is no session in the browser to read: the cookie is httpOnly, so the
 * only source of truth is `GET /auth/me`. `ready` is false until that first
 * answer arrives, which is what keeps the header from flashing "Sign in" at
 * someone who is already signed in.
 *
 * With no VITE_API_URL the app has no accounts at all; `configured` is false
 * and the auth screens say so instead of failing silently.
 */
export function AuthProvider({ children }) {
  const configured = isApiConfigured();
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!configured);

  const refresh = useCallback(async () => {
    if (!configured) return null;
    const me = await api.me().catch(() => null);
    setUser(me);
    return me;
  }, [configured]);

  useEffect(() => {
    if (!configured) return undefined;
    let alive = true;
    api
      .me()
      .then((me) => {
        if (alive) setUser(me);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, [configured]);

  const can = useCallback((permission) => Boolean(user?.permissions?.includes(permission)), [user]);

  const register = useCallback((input) => api.register(input), []);
  const resendVerification = useCallback((input) => api.resendVerification(input), []);

  const verify = useCallback(
    async (input) => {
      const result = await api.verifyEmail(input);
      const me = await refresh();
      return { ...result, user: me };
    },
    [refresh],
  );

  const signIn = useCallback(
    async (input) => {
      await api.login(input);
      const me = await refresh();
      return me;
    },
    [refresh],
  );

  const signOut = useCallback(async () => {
    await api.logout().catch(() => {});
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (input) => {
      await api.updateProfile(input);
      return refresh();
    },
    [refresh],
  );

  const changePassword = useCallback((input) => api.changePassword(input), []);

  const forgot = useCallback((input) => api.forgotPassword(input), []);
  const reset = useCallback((input) => api.resetPassword(input), []);

  const value = useMemo(
    () => ({ configured, ready, user, can, refresh, register, resendVerification, verify, signIn, signOut, forgot, reset, updateProfile, changePassword }),
    [configured, ready, user, can, refresh, register, resendVerification, verify, signIn, signOut, forgot, reset, updateProfile, changePassword],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
