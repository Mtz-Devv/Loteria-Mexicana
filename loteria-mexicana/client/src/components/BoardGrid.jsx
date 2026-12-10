import LoteriaCard from './LoteriaCard';
import { toIndexSet } from '../lib/patterns';

/** PokéTabla 4x4. marked / highlight: índices 0..15. */
export default function BoardGrid({ matrix, marked = [], highlight = [], size = 'md', onCellClick, shakeIndex = null, className = '' }) {
  const markedSet = toIndexSet(marked); // índices, pares [fila, col] o matriz booleana
  const highlightSet = toIndexSet(highlight);
  const gap = size === 'xs' ? 'gap-0.5' : size === 'sm' ? 'gap-1' : 'gap-1.5 sm:gap-2';

  return (
    <div role="grid" aria-label="PokéTabla 4x4" className={`grid grid-cols-4 ${gap} ${className}`}>
      {matrix.map((row, r) =>
        row.map((cell, c) => {
          const index = r * 4 + c;
          const cardId = typeof cell === 'object' ? cell.id : cell;
          return (
            <LoteriaCard
              key={`${index}-${cardId}`}
              card={cell}
              size={size}
              marked={markedSet.has(index)}
              highlight={highlightSet.has(index)}
              shaking={shakeIndex === index}
              onClick={onCellClick ? () => onCellClick(r, c, index) : undefined}
            />
          );
        }),
      )}
    </div>
  );
}
