import { TOTAL_CARDS } from './cards.js';

// 15 PokéTablas fijas de 4x4 (ids de carta), generadas con una semilla para que siempre sean las mismas.
export const BOARD_COUNT = 15;
export const SIZE = 4;

function mulberry32(seed) {
  return function rand() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateBoards() {
  const rand = mulberry32(20261202);
  const seen = new Set();
  const boards = [];
  while (boards.length < BOARD_COUNT) {
    const deck = Array.from({ length: TOTAL_CARDS }, (_, i) => i + 1);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const cells = deck.slice(0, SIZE * SIZE);
    const key = [...cells].sort((a, b) => a - b).join(',');
    if (seen.has(key)) continue; // tableros con cartas idénticas no se permiten
    seen.add(key);
    const id = boards.length + 1;
    const matrix = Array.from({ length: SIZE }, (_, r) => cells.slice(r * SIZE, r * SIZE + SIZE));
    boards.push({ id, nombre: `PokéTabla #${id}`, matrix });
  }
  return boards;
}

export const BOARDS = generateBoards();

export const getBoard = (id) => BOARDS.find((b) => b.id === Number(id)) ?? null;
