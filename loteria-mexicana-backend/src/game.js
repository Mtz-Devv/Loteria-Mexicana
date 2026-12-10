import { Router } from 'express';
import crypto from 'node:crypto';
import { getBoard, BOARD_COUNT } from './boards.js';
import { cardById, cardName, cellInfo, TOTAL_CARDS } from './cards.js';
import { checkWin, PATTERN_LABELS } from './patterns.js';
import { onLogout } from './auth.js';

const CALL_INTERVAL_MS = Number(process.env.CALL_INTERVAL_MS) || 6000; // da tiempo a leer el verso
const FIRST_CALL_DELAY_MS = 2500;
const POLL_TIMEOUT_MS = 20000; // sin eventos en 20 s → 204 No Content
const MIN_PLAYERS = 1;
const MAX_PLAYERS = 5;
const BOT_NAME = 'Entrenador CPU';
const BOT_MIN_DELAY_MS = 1200;
const BOT_MAX_DELAY_MS = 3500;
const MODES = ['pvp', 'pve'];
const ENDED = new Set(['finished', 'cancelled']);

/** @type {Map<string, any>} */
const games = new Map();

// ---------------------------------------------------------------- utilidades

function shuffle(array) {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function newRoomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = Array.from({ length: 6 }, () => alphabet[crypto.randomInt(alphabet.length)]).join('');
  } while ([...games.values()].some((g) => g.roomCode === code && !ENDED.has(g.status)));
  return code;
}

const allBoardIds = () => Array.from({ length: BOARD_COUNT }, (_, i) => i + 1);
const takenBoards = (game, exceptUserId) =>
  new Set(game.players.filter((p) => p.userId !== exceptUserId).map((p) => p.boardId));
const humans = (game) => game.players.filter((p) => !p.isBot);
const botOf = (game) => game.players.find((p) => p.isBot);

function httpError(status, message, code) {
  return Object.assign(new Error(message), { status, code, expose: true });
}

/** Elige la PokéTabla pedida (si está libre) o una libre al azar. */
function resolveBoard(game, userId, requested) {
  const taken = takenBoards(game, userId);
  if (requested != null) {
    const id = Number(requested);
    if (!Number.isInteger(id) || id < 1 || id > BOARD_COUNT) throw httpError(400, `La PokéTabla debe ser del 1 al ${BOARD_COUNT}.`);
    if (taken.has(id)) throw httpError(409, `La PokéTabla #${id} ya la tiene otro entrenador.`, 'BOARD_TAKEN');
    return id;
  }
  const free = allBoardIds().filter((id) => !taken.has(id));
  return free[crypto.randomInt(free.length)];
}

function setBoard(player, boardId) {
  player.boardId = boardId;
  player.cells = getBoard(boardId).matrix.flat(); // matriz 4x4 aplanada (índice = fila*4 + col)
  player.marked = new Set();
}

function createPlayer(user, boardId, isBot = false) {
  const player = { userId: user.id, username: user.username, isBot, joinedAt: Date.now() };
  setBoard(player, boardId);
  return player;
}

const toMatrix = (cells) => [0, 1, 2, 3].map((r) => cells.slice(r * 4, r * 4 + 4).map(cellInfo));
const calledCards = (game) => game.deck.slice(0, game.calledCount);

// ------------------------------------------------------- estado y eventos

/** Estado público de la partida (igual para todos los jugadores). */
function view(game) {
  const called = calledCards(game);
  const current = called.at(-1);
  return {
    id: game.id,
    roomCode: game.roomCode,
    mode: game.mode, // pvp | pve
    status: game.status, // waiting | playing | finished | cancelled
    hostId: game.hostId,
    minPlayers: MIN_PLAYERS,
    maxPlayers: game.maxPlayers,
    playerCount: game.players.length,
    canStart: game.status === 'waiting' && game.players.length >= MIN_PLAYERS,
    hasBot: Boolean(botOf(game)),
    winPattern: game.winPattern,
    winPatternLabel: PATTERN_LABELS[game.winPattern],
    autoWin: game.autoWin,
    callIntervalMs: CALL_INTERVAL_MS,
    totalCards: TOTAL_CARDS,
    calledCards: called,
    currentCard: current ? cardById(current) : null, // { id, nombre, verso, tipo, slug, emoji, color, imagen_url }
    players: game.players.map((p) => ({
      userId: p.userId,
      username: p.username,
      isBot: p.isBot,
      isHost: p.userId === game.hostId,
      boardId: p.boardId,
      boardNombre: `PokéTabla #${p.boardId}`,
      matrix: toMatrix(p.cells),
      marked: [...p.marked].sort((a, b) => a - b),
      markedCount: p.marked.size,
    })),
    winner: game.winner,
    endReason: game.endReason, // loteria | deck | empty | null
    lastEventId: game.eventSeq,
    createdAt: game.createdAt,
  };
}

function addEvent(game, type, payload = {}) {
  game.events.push({ id: ++game.eventSeq, type, payload, at: Date.now() });
}

/** Responde a todos los clientes en espera de Long Polling con los eventos nuevos. */
function flush(game) {
  game.updatedAt = Date.now();
  const waiters = game.waiters;
  game.waiters = [];
  const state = view(game);
  for (const w of waiters) {
    clearTimeout(w.timer);
    if (w.res.headersSent) continue;
    w.res.json({ events: game.events.filter((e) => e.id > w.lastEventId), game: state, lastEventId: game.eventSeq });
  }
}

const emit = (game, type, payload) => {
  addEvent(game, type, payload);
  flush(game);
};

function stopTimers(game) {
  clearInterval(game.interval);
  game.timers.forEach(clearTimeout);
  game.timers = [];
}

// ---------------------------------------------------------- ciclo del juego

function startGame(game, startedBy) {
  game.status = 'playing';
  game.startedAt = Date.now();
  game.timers.push(
    setTimeout(() => {
      callNextCard(game);
      game.interval = setInterval(() => callNextCard(game), CALL_INTERVAL_MS);
    }, FIRST_CALL_DELAY_MS),
  );
  emit(game, 'game_started', { playerCount: game.players.length, startedBy });
}

function callNextCard(game) {
  if (game.status !== 'playing') return;
  if (game.calledCount >= TOTAL_CARDS) {
    game.status = 'finished';
    game.endReason = 'deck';
    stopTimers(game);
    return emit(game, 'deck_exhausted', { totalCalled: game.calledCount });
  }
  game.calledCount++;
  const card = cardById(game.deck[game.calledCount - 1]);
  emit(game, 'card_called', {
    cardId: card.id,
    nombre: card.nombre,
    verso: card.verso,
    tipo: card.tipo,
    number: game.calledCount,
  });

  // El Entrenador CPU pone su Pokébola con un retraso "humano".
  const bot = botOf(game);
  const index = bot ? bot.cells.indexOf(card.id) : -1;
  if (index !== -1) {
    const delay = BOT_MIN_DELAY_MS + Math.random() * (BOT_MAX_DELAY_MS - BOT_MIN_DELAY_MS);
    game.timers.push(setTimeout(() => botMark(game, bot, index), delay));
  }
}

function botMark(game, bot, index) {
  if (game.status !== 'playing' || !game.players.includes(bot)) return;
  bot.marked.add(index);
  addEvent(game, 'card_marked', markPayload(bot, index));
  const win = checkWin(bot.marked, game.winPattern); // la CPU siempre canta su victoria
  if (win) declareWinner(game, bot, win);
  else flush(game);
}

const markPayload = (player, index) => ({
  userId: player.userId,
  username: player.username,
  isBot: player.isBot,
  index,
  cardId: player.cells[index],
  nombre: cardName(player.cells[index]),
  markedCount: player.marked.size,
});

function declareWinner(game, player, win) {
  game.status = 'finished';
  game.endReason = 'loteria';
  stopTimers(game);
  game.winner = {
    userId: player.userId,
    username: player.username,
    isBot: player.isBot,
    boardId: player.boardId,
    pattern: win.pattern,
    patternLabel: PATTERN_LABELS[win.pattern],
    cells: win.cells,
  };
  emit(game, 'game_won', game.winner);
}

function removePlayer(game, userId) {
  const leaver = game.players.find((p) => p.userId === userId);
  if (!leaver || ENDED.has(game.status)) return;
  game.players = game.players.filter((p) => p.userId !== userId);

  // El anfitrión siempre es un humano: pasa al humano más antiguo.
  let newHostId = null;
  if (game.hostId === userId && humans(game).length > 0) {
    game.hostId = humans(game)[0].userId;
    newHostId = game.hostId;
  }
  addEvent(game, 'player_left', {
    userId,
    username: leaver.username,
    isBot: leaver.isBot,
    newHostId,
    playerCount: game.players.length,
  });

  if (humans(game).length === 0) {
    game.status = 'cancelled';
    game.endReason = 'empty';
    stopTimers(game);
    addEvent(game, 'game_cancelled', { reason: 'empty' });
  }
  flush(game);
}

function addBot(game) {
  const bot = createPlayer({ id: `cpu-${game.id}`, username: BOT_NAME }, resolveBoard(game, null, null), true);
  game.players.push(bot);
  addEvent(game, 'player_joined', { userId: bot.userId, username: bot.username, boardId: bot.boardId, isBot: true });
  return bot;
}

function leaveActiveGames(userId, exceptGameId) {
  for (const game of games.values()) {
    if (game.id !== exceptGameId && !ENDED.has(game.status) && game.players.some((p) => p.userId === userId)) {
      removePlayer(game, userId);
    }
  }
}

onLogout((userId) => leaveActiveGames(userId));

// Limpieza de partidas viejas.
setInterval(() => {
  const now = Date.now();
  for (const [id, game] of games) {
    const idleMs = now - game.updatedAt;
    if ((ENDED.has(game.status) && idleMs > 30 * 60_000) || idleMs > 2 * 60 * 60_000) {
      stopTimers(game);
      game.waiters.forEach((w) => !w.res.headersSent && w.res.status(410).json({ error: 'La partida expiró.' }));
      games.delete(id);
    }
  }
}, 5 * 60_000).unref();

// ------------------------------------------------------------------- rutas

export const gameRouter = Router();

function loadGame(req) {
  const game = games.get(req.params.id);
  if (!game) throw httpError(404, 'La partida no existe.');
  const player = game.players.find((p) => p.userId === req.user.id);
  if (!player) throw httpError(403, 'No estás en esta partida.');
  return { game, player };
}

function requireHostInWaiting(game, userId) {
  if (game.hostId !== userId) throw httpError(403, 'Solo el anfitrión puede hacer eso.');
  if (game.status !== 'waiting') throw httpError(409, 'La partida ya inició.', 'ALREADY_STARTED');
}

const send = (res, game, status = 200) => res.status(status).json({ game: view(game) });

// Crear partida: sala para entrenadores (pvp) o batalla directa contra la CPU (pve).
gameRouter.post('/create', (req, res) => {
  const body = req.body ?? {};
  const mode = body.mode ?? 'pvp';
  if (!MODES.includes(mode)) throw httpError(400, 'El modo debe ser "pvp" o "pve".');
  const maxPlayers = mode === 'pve' ? 2 : body.maxPlayers == null ? MAX_PLAYERS : Number(body.maxPlayers);
  if (!Number.isInteger(maxPlayers) || maxPlayers < MIN_PLAYERS || maxPlayers > MAX_PLAYERS) {
    throw httpError(400, `maxPlayers debe estar entre ${MIN_PLAYERS} y ${MAX_PLAYERS}.`);
  }
  const winPattern = body.winPattern ?? 'any';
  if (!PATTERN_LABELS[winPattern]) throw httpError(400, 'Patrón de victoria inválido.');

  leaveActiveGames(req.user.id);
  const game = {
    id: crypto.randomUUID(),
    roomCode: newRoomCode(),
    mode,
    status: 'waiting',
    hostId: req.user.id,
    maxPlayers,
    winPattern,
    autoWin: body.autoWin == null ? true : Boolean(body.autoWin),
    deck: shuffle(Array.from({ length: TOTAL_CARDS }, (_, i) => i + 1)),
    calledCount: 0,
    players: [],
    winner: null,
    endReason: null,
    events: [],
    eventSeq: 0,
    waiters: [],
    timers: [],
    interval: null,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  const player = createPlayer(req.user, resolveBoard(game, req.user.id, body.boardId));
  game.players.push(player);
  games.set(game.id, game);
  addEvent(game, 'player_joined', { userId: player.userId, username: player.username, boardId: player.boardId, isBot: false });

  if (mode === 'pve') {
    addBot(game);
    startGame(game, req.user.username); // arranca directo en "playing"
  }
  send(res, game, 201);
});

// Unirse con código de sala.
gameRouter.post('/join', (req, res) => {
  const roomCode = String(req.body?.roomCode ?? '').trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(roomCode)) throw httpError(400, 'El código debe tener 6 caracteres.');
  const candidates = [...games.values()].filter((g) => g.roomCode === roomCode);
  const game = candidates.find((g) => !ENDED.has(g.status)) ?? candidates.at(-1);
  if (!game || ENDED.has(game.status)) throw httpError(404, 'No existe ninguna partida con ese código.', 'NOT_FOUND');
  if (game.players.some((p) => p.userId === req.user.id)) return send(res, game); // ya estaba dentro
  if (game.status !== 'waiting') throw httpError(409, 'Esa partida ya inició, no se puede entrar.', 'ALREADY_STARTED');
  if (game.players.length >= game.maxPlayers) {
    throw httpError(409, `La sala está llena (máximo ${game.maxPlayers} jugadores).`, 'ROOM_FULL');
  }
  const boardId = resolveBoard(game, req.user.id, req.body?.boardId);
  leaveActiveGames(req.user.id, game.id);
  const player = createPlayer(req.user, boardId);
  game.players.push(player);
  emit(game, 'player_joined', { userId: player.userId, username: player.username, boardId, isBot: false });
  send(res, game);
});

gameRouter.get('/:id', (req, res) => send(res, loadGame(req).game));

// Cambiar de PokéTabla (solo en la sala de espera).
gameRouter.post('/:id/board', (req, res) => {
  const { game, player } = loadGame(req);
  if (game.status !== 'waiting') throw httpError(409, 'Ya no se puede cambiar de PokéTabla: la partida inició.');
  const boardId = resolveBoard(game, player.userId, req.body?.boardId ?? null);
  if (boardId !== player.boardId) {
    setBoard(player, boardId);
    emit(game, 'board_changed', { userId: player.userId, username: player.username, boardId });
  }
  send(res, game);
});

// Agregar al Entrenador CPU a la sala (solo anfitrión).
gameRouter.post('/:id/bot', (req, res) => {
  const { game } = loadGame(req);
  requireHostInWaiting(game, req.user.id);
  if (botOf(game)) throw httpError(409, 'El Entrenador CPU ya está en la sala.', 'BOT_EXISTS');
  if (game.players.length >= game.maxPlayers) {
    throw httpError(409, `La sala está llena (máximo ${game.maxPlayers} jugadores).`, 'ROOM_FULL');
  }
  addBot(game);
  flush(game);
  send(res, game);
});

// Quitar al Entrenador CPU (solo anfitrión).
gameRouter.delete('/:id/bot', (req, res) => {
  const { game } = loadGame(req);
  requireHostInWaiting(game, req.user.id);
  const bot = botOf(game);
  if (!bot) throw httpError(404, 'No hay Entrenador CPU en la sala.', 'NO_BOT');
  removePlayer(game, bot.userId);
  send(res, game);
});

// Iniciar (solo el anfitrión, desde 1 jugador).
gameRouter.post('/:id/start', (req, res) => {
  const { game } = loadGame(req);
  requireHostInWaiting(game, req.user.id);
  if (game.players.length < MIN_PLAYERS) throw httpError(409, 'No hay jugadores suficientes.');
  startGame(game, req.user.username);
  send(res, game);
});

// Long Polling (máx. 20 s → 204).
gameRouter.get('/:id/poll', (req, res) => {
  const { game } = loadGame(req);
  let lastEventId = Number(req.query.lastEventId ?? 0);
  if (!Number.isFinite(lastEventId) || lastEventId < 0) lastEventId = 0;

  const pending = game.events.filter((e) => e.id > lastEventId);
  if (pending.length > 0 || ENDED.has(game.status)) {
    return res.json({ events: pending, game: view(game), lastEventId: game.eventSeq });
  }
  const waiter = { res, lastEventId };
  const remove = () => {
    clearTimeout(waiter.timer);
    game.waiters = game.waiters.filter((w) => w !== waiter);
  };
  waiter.timer = setTimeout(() => {
    remove();
    if (!res.headersSent) res.status(204).end();
  }, POLL_TIMEOUT_MS);
  game.waiters.push(waiter);
  res.on('close', remove); // el cliente abortó (AbortController) o ya se respondió
});

// Marcar una casilla con una Pokébola.
gameRouter.post('/:id/mark', (req, res) => {
  const { game, player } = loadGame(req);
  if (game.status !== 'playing') throw httpError(409, 'La partida no está en curso.');
  const row = Number(req.body?.row);
  const col = Number(req.body?.col);
  if (![row, col].every((n) => Number.isInteger(n) && n >= 0 && n < 4)) throw httpError(400, 'Casilla inválida.');
  const index = row * 4 + col;
  const cardId = player.cells[index];
  if (player.marked.has(index)) return send(res, game);
  if (!calledCards(game).includes(cardId)) {
    throw httpError(409, `¡${cardName(cardId)} todavía no ha salido!`, 'NOT_CALLED');
  }
  player.marked.add(index);
  addEvent(game, 'card_marked', markPayload(player, index));
  const win = game.autoWin ? checkWin(player.marked, game.winPattern) : null;
  if (win) declareWinner(game, player, win); // victoria automática
  else flush(game);
  send(res, game);
});

// ¡POKÉLOTERÍA! Reclamo manual: el servidor valida el patrón.
gameRouter.post('/:id/loteria', (req, res) => {
  const { game, player } = loadGame(req);
  if (game.status !== 'playing') throw httpError(409, 'La partida no está en curso.');
  const win = checkWin(player.marked, game.winPattern);
  if (!win) throw httpError(400, `¡Falsa PokéLotería! Aún no completas: ${PATTERN_LABELS[game.winPattern]}.`, 'FALSE_LOTERIA');
  declareWinner(game, player, win);
  send(res, game);
});

gameRouter.post('/:id/leave', (req, res) => {
  const { game } = loadGame(req);
  removePlayer(game, req.user.id);
  send(res, game);
});
