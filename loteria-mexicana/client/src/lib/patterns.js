// Mismos patrones que valida el servidor (matriz 4x4, índices 0..15).
export const PATTERNS = [
  { id: 'horizontal', label: 'Línea horizontal', hint: 'Cualquier fila completa' },
  { id: 'vertical', label: 'Línea vertical', hint: 'Cualquier columna completa' },
  { id: 'diagonal', label: 'Diagonal', hint: 'Esquina a esquina' },
  { id: 'full', label: 'PokéTabla completa', hint: 'Las 16 casillas' },
  { id: 'any', label: 'Cualquier patrón', hint: 'Lo primero que se complete' },
];

const PATTERN_ALIASES = { full_board: 'full', tablero_completo: 'full' };

/** El backend puede usar "full_board" (o "tablero_completo"); internamente usamos "full". */
export const normalizePattern = (id) => PATTERN_ALIASES[id] ?? id;

export const patternLabel = (id) => PATTERNS.find((p) => p.id === normalizePattern(id))?.label ?? id;

const r = [0, 1, 2, 3];
export const LINES = {
  horizontal: r.map((row) => r.map((c) => row * 4 + c)),
  vertical: r.map((c) => r.map((row) => row * 4 + c)),
  diagonal: [r.map((i) => i * 5), r.map((i) => i * 4 + 3 - i)],
  full: [[...Array(16).keys()]],
};

/** Celdas de ejemplo para dibujar el icono de cada patrón. */
export const PATTERN_PREVIEW = {
  horizontal: LINES.horizontal[1],
  vertical: LINES.vertical[2],
  diagonal: LINES.diagonal[0],
  full: LINES.full[0],
  full_board: LINES.full[0],
  any: [...LINES.horizontal[0], ...LINES.diagonal[1]],
};

/** Normaliza casillas (índices, pares [fila, col] o matriz booleana) a un Set 0..15. */
export function toIndexSet(cells) {
  const set = new Set();
  if (!cells) return set;
  const list = cells instanceof Set ? [...cells] : Array.isArray(cells) ? cells : [];

  const isBoolMatrix =
    list.length === 4 &&
    list.every((row) => Array.isArray(row) && row.length === 4 && row.every((v) => typeof v === 'boolean'));
  if (isBoolMatrix) {
    list.forEach((row, ri) => row.forEach((v, ci) => v && set.add(ri * 4 + ci)));
    return set;
  }
  for (const cell of list) {
    if (Array.isArray(cell) && cell.length === 2) {
      const [row, col] = cell.map(Number);
      if (Number.isInteger(row) && Number.isInteger(col) && row >= 0 && row < 4 && col >= 0 && col < 4) set.add(row * 4 + col);
    } else {
      const index = Number(cell);
      if (Number.isInteger(index) && index >= 0 && index < 16) set.add(index);
    }
  }
  return set;
}

const typesFor = (winPattern) => {
  const id = normalizePattern(winPattern);
  if (id === 'any') return ['horizontal', 'vertical', 'diagonal', 'full'];
  return LINES[id] ? [id] : [];
};

export function checkWin(marked, winPattern) {
  const set = toIndexSet(marked);
  for (const type of typesFor(winPattern)) {
    for (const line of LINES[type]) if (line.every((i) => set.has(i))) return { pattern: type, cells: line };
  }
  return null;
}

/** Cuántas casillas le faltan al jugador para su línea más cercana. */
export function cellsToWin(marked, winPattern) {
  const set = toIndexSet(marked);
  let best = 16;
  for (const type of typesFor(winPattern)) {
    for (const line of LINES[type]) best = Math.min(best, line.filter((i) => !set.has(i)).length);
  }
  return best;
}
