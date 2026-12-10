import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, session, setUnauthorizedHandler } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (session.getToken() ? session.getUser() : null));
  const [loading, setLoading] = useState(() => Boolean(session.getToken()));

  const clearSession = useCallback(() => {
    session.clear();
    setUser(null);
  }, []);

  // Valida el JWT guardado (p. ej. si el servidor se reinició) y define qué hacer ante un 401.
  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    if (!session.getToken()) return;
    api('/auth/me')
      .then(({ user }) => setUser(user))
      .catch(clearSession)
      .finally(() => setLoading(false));
  }, [clearSession]);

  /** Inicio de sesión: POST /api/auth/login { identifier, password } → { token, user }. */
  const login = useCallback(async ({ identifier, password }) => {
    const data = await api('/auth/login', { method: 'POST', body: { identifier, password } });
    session.save(data);
    setUser(data.user);
  }, []);

  /** Registro: POST /api/auth/register { username, email, password } → { token, user }. */
  const register = useCallback(async ({ username, email, password }) => {
    const data = await api('/auth/register', { method: 'POST', body: { username, email, password } });
    session.save(data);
    setUser(data.user);
  }, []);

  /** Entrada como invitado: POST /api/auth/guest { nombre } → { token, user }. */
  const enter = useCallback(async (nombre) => {
    const data = await api('/auth/guest', { method: 'POST', body: { nombre } });
    session.save(data);
    setUser(data.user);
  }, []);

  // El backend revoca el token y saca al jugador de su sala.
  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({ user, loading, login, register, enter, logout }),
    [user, loading, login, register, enter, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
