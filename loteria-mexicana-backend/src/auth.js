import { Router } from 'express';
import crypto from 'node:crypto';

// Entrada como invitado: solo nombre → JWT (HS256) firmado con crypto nativo de Node.
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_S = 60 * 60 * 12; // 12 h
const revoked = new Map(); // jti -> exp (tokens cerrados con logout)
const logoutListeners = new Set();

const b64url = (value) => Buffer.from(value).toString('base64url');
const hmac = (data) => crypto.createHmac('sha256', JWT_SECRET).update(data).digest();

export function signJwt(payload) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ ...payload, jti: crypto.randomUUID(), iat: now, exp: now + TOKEN_TTL_S }));
  return `${header}.${body}.${hmac(`${header}.${body}`).toString('base64url')}`;
}

export function verifyJwt(token) {
  const [header, body, signature] = String(token).split('.');
  if (!header || !body || !signature) return null;
  const expected = hmac(`${header}.${body}`);
  const given = Buffer.from(signature, 'base64url');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now() / 1000) return null;
    if (revoked.has(payload.jti)) return null;
    return payload;
  } catch {
    return null;
  }
}

/** Se llama cuando un usuario cierra sesión (p. ej. para sacarlo de su sala). */
export function onLogout(fn) {
  logoutListeners.add(fn);
  return () => logoutListeners.delete(fn);
}

/** Middleware: exige "Authorization: Bearer <jwt>" válido. */
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  const payload = scheme === 'Bearer' && token ? verifyJwt(token) : null;
  if (!payload) return res.status(401).json({ error: 'Tu sesión no es válida o expiró. Ingresa tu nombre de nuevo.' });
  req.user = { id: payload.sub, username: payload.name };
  req.jwt = payload;
  next();
}

export const authRouter = Router();

authRouter.post('/guest', (req, res) => {
  // eslint-disable-next-line no-control-regex
  const nombre = String(req.body?.nombre ?? '').replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim();
  if (nombre.length < 2 || nombre.length > 32) {
    return res.status(400).json({ error: 'El nombre debe tener entre 2 y 32 caracteres.' });
  }
  const user = { id: crypto.randomUUID(), username: nombre };
  res.status(201).json({ token: signJwt({ sub: user.id, name: user.username }), user });
});

authRouter.get('/me', requireAuth, (req, res) => res.json({ user: req.user }));

authRouter.post('/logout', requireAuth, (req, res) => {
  revoked.set(req.jwt.jti, req.jwt.exp);
  for (const fn of logoutListeners) fn(req.user.id);
  res.status(204).end();
});

// Limpia tokens revocados ya expirados.
setInterval(() => {
  const now = Date.now() / 1000;
  for (const [jti, exp] of revoked) if (exp < now) revoked.delete(jti);
}, 10 * 60_000).unref();
