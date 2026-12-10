import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { authRouter, requireAuth } from './auth.js';
import { gameRouter } from './game.js';
import { BOARDS } from './boards.js';
import { CARDS, cardBySlug, cellInfo } from './cards.js';
import { renderCardSvg } from './cardSvg.js';
import { PATTERN_LABELS } from './patterns.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const app = express();

// CORS: el cliente llama directo a la API (sin cookies, autenticación por header Bearer).
app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.set('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json());

// Rutas públicas
app.use('/api/auth', authRouter);
app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Imágenes SVG de las cartas (públicas: las usan las etiquetas <img>).
app.get('/cards/:file', (req, res) => {
  const match = /^([a-z0-9-]+)\.svg$/.exec(req.params.file);
  const card = match && cardBySlug(match[1]);
  if (!card) return res.status(404).type('text/plain').send('Carta no encontrada');
  res.type('image/svg+xml').set('Cache-Control', 'public, max-age=86400').send(renderCardSvg(card));
});

// Rutas protegidas con JWT
app.get('/api/cards', requireAuth, (_req, res) => res.json({ cards: CARDS }));
app.get('/api/boards', requireAuth, (_req, res) =>
  res.json({ boards: BOARDS.map((b) => ({ ...b, matrix: b.matrix.map((row) => row.map(cellInfo)) })) }),
);
app.get('/api/patterns', requireAuth, (_req, res) => res.json({ patterns: PATTERN_LABELS }));
app.use('/api/game', requireAuth, gameRouter);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));

// Opcional: sirve el frontend compilado (npm run build en loteria-mexicana).
// Por defecto busca la carpeta hermana ../loteria-mexicana/client/dist; se cambia con CLIENT_DIST.
const dist = process.env.CLIENT_DIST
  ? path.resolve(process.env.CLIENT_DIST)
  : path.join(__dirname, '..', '..', 'loteria-mexicana', 'client', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api|cards).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  if (!err.expose) console.error(err);
  res.status(err.status || 500).json({
    error: err.expose ? err.message : 'Error interno del servidor.',
    ...(err.code && { code: err.code }),
  });
});

app.listen(PORT, () => console.log(`⚡ API de Lotería Pokémon escuchando en http://localhost:${PORT}`));
