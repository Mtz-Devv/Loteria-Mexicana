import { API_BASE } from './config';

// Cliente HTTP con autenticación Bearer.
const TOKEN_KEY = 'loteria_token';
const USER_KEY = 'loteria_user';

export const session = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  getUser: () => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY));
    } catch {
      return null;
    }
  },
  save: ({ token, user }) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

let unauthorizedHandler = () => {};
/** El AuthContext registra aquí qué hacer si el backend responde 401. */
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = data?.code;
    this.data = data;
  }
}

const FALLBACK_MESSAGES = {
  400: 'Datos inválidos.',
  403: 'No tienes permiso para hacer eso.',
  404: 'No se encontró lo que buscabas.',
  409: 'No se pudo completar la acción.',
};

export async function api(path, { method = 'GET', body, signal } = {}) {
  const headers = { Accept: 'application/json' };
  const token = session.getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${API_BASE}/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(`No se pudo conectar con el servidor (${API_BASE}).`, 0);
  }

  if (res.status === 204) return null; // p. ej. timeout normal del Long Polling
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    // 401 en login/registro = credenciales inválidas, no sesión vencida.
    const isPublicAuth = path === '/auth/guest' || path === '/auth/login' || path === '/auth/register';
    if (res.status === 401 && !isPublicAuth) unauthorizedHandler();
    throw new ApiError(data?.error || FALLBACK_MESSAGES[res.status] || `Error ${res.status}`, res.status, data);
  }
  return data;
}

/** Las rutas de partida responden { game }; esto lo extrae. */
export const gameApi = {
  create: (options) => api('/game/create', { method: 'POST', body: options }).then((d) => d.game),
  join: (roomCode, boardId) =>
    api('/game/join', { method: 'POST', body: { roomCode, ...(boardId && { boardId }) } }).then((d) => d.game),
  get: (id, signal) => api(`/game/${id}`, { signal }).then((d) => d.game),
  changeBoard: (id, boardId) => api(`/game/${id}/board`, { method: 'POST', body: { boardId } }).then((d) => d.game),
  start: (id) => api(`/game/${id}/start`, { method: 'POST' }).then((d) => d.game),
  addBot: (id) => api(`/game/${id}/bot`, { method: 'POST' }).then((d) => d.game),
  removeBot: (id) => api(`/game/${id}/bot`, { method: 'DELETE' }).then((d) => d.game),
  mark: (id, row, col) => api(`/game/${id}/mark`, { method: 'POST', body: { row, col } }).then((d) => d.game),
  loteria: (id) => api(`/game/${id}/loteria`, { method: 'POST' }).then((d) => d.game),
  leave: (id) => api(`/game/${id}/leave`, { method: 'POST' }).then((d) => d.game),
  poll: (id, lastEventId, signal) => api(`/game/${id}/poll?lastEventId=${lastEventId}`, { signal }),
};
