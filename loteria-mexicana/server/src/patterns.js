// Patrones ganadores sobre una matriz 4x4 (índices 0..15, fila por fila).
export const PATTERN_LABELS = {
  horizontal: 'Línea horizontal',
  vertical: 'Línea vertical',
  diagonal: 'Diagonal',
  full: 'PokéTabla completa',
  any: 'Cualquier patrón',
};

const N = 4;
const range = [...Array(N).keys()];

export const LINES = {
  horizontal: range.map((r) => range.map((c) => r * N + c)),
  vertical: range.map((c) => range.map((r) => r * N + c)),
  diagonal: [range.map((i) => i * N + i), range.map((i) => i * N + (N - 1 - i))],
  full: [[...Array(N * N).keys()]],
};

/** Devuelve { pattern, cells } si las casillas marcadas forman el patrón pedido, o null. */
export function checkWin(marked, winPattern) {
  const has = (i) => (marked instanceof Set ? marked.has(i) : marked.includes(i));
  const types = winPattern === 'any' ? ['horizontal', 'vertical', 'diagonal', 'full'] : [winPattern];
  for (const type of types) {
    for (const line of LINES[type] ?? []) {
      if (line.every(has)) return { pattern: type, cells: line };
    }
  }
  return null;
}
