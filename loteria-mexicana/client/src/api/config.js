// URL base del backend: VITE_API_URL o el mismo host en el puerto 3000.
function resolveApiBase() {
  const fromEnv = (import.meta.env.VITE_API_URL ?? '').trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, '');
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
    return `${protocol}//${window.location.hostname}:3000`;
  }
  return 'http://localhost:3000';
}

export const API_BASE = resolveApiBase();

/** Convierte rutas relativas del backend (p. ej. "/cards/01-pikachu.svg") en URL absolutas. */
export function assetUrl(url) {
  if (!url) return url;
  return /^https?:\/\//i.test(url) ? url : `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}
