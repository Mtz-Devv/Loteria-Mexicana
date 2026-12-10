import { useEffect, useState } from 'react';
import BoardGrid from './BoardGrid';

/** Selector de PokéTablas: índice + visor grande. takenBy: tablas ocupadas. */
export default function BoardGallery({ boards, selectedId, onSelect, takenBy = new Map(), busyId = null, disabled = false }) {
  const [viewedId, setViewedId] = useState(selectedId ?? boards[0]?.id ?? null);

  // Muestra el tablero seleccionado o el primero.
  useEffect(() => {
    if (boards.length === 0) return;
    if (!boards.some((b) => b.id === viewedId)) setViewedId(selectedId ?? boards[0].id);
  }, [boards, selectedId, viewedId]);

  if (boards.length === 0) return null;

  const viewedIndex = Math.max(0, boards.findIndex((b) => b.id === viewedId));
  const viewed = boards[viewedIndex];
  const owner = takenBy.get(viewed.id);
  const isMine = viewed.id === selectedId;
  const go = (step) => setViewedId(boards[(viewedIndex + step + boards.length) % boards.length].id);

  let status;
  if (busyId === viewed.id) status = 'Cambiando de tablero...';
  else if (isMine) status = 'Es tu tablero actual.';
  else if (owner) status = `Ocupado por ${owner}.`;
  else status = 'Disponible.';

  return (
    <div className="grid items-start gap-4 md:grid-cols-[240px_1fr]">
      {/* Índice de tableros */}
      <div className="surface">
        <div className="flex items-center justify-between gap-2 border-b border-[#d6d3c9] p-2 text-sm">
          <button type="button" onClick={() => go(-1)} className="action-btn border border-[#d6d3c9] bg-white px-2 py-1 hover:bg-[#faf9f6]" aria-label="Tablero anterior">
            ← Ant.
          </button>
          <span className="text-slate-600" aria-live="polite">
            {viewedIndex + 1} / {boards.length}
          </span>
          <button type="button" onClick={() => go(1)} className="action-btn border border-[#d6d3c9] bg-white px-2 py-1 hover:bg-[#faf9f6]" aria-label="Tablero siguiente">
            Sig. →
          </button>
        </div>

        <ul className="max-h-[380px] overflow-y-auto p-1" aria-label="Tableros">
          {boards.map((board) => {
            const active = board.id === viewed.id;
            const taker = takenBy.get(board.id);
            const tag = board.id === selectedId ? 'TUYO' : taker ?? 'Libre';
            return (
              <li key={board.id}>
                <button
                  type="button"
                  onClick={() => setViewedId(board.id)}
                  aria-current={active ? 'true' : undefined}
                  className={`flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-sm ${
                    active ? 'bg-[#0f4c5c] text-white' : 'hover:bg-[#f5f2eb]'
                  }`}
                >
                  <span className="truncate font-semibold">{board.nombre}</span>
                  <span
                    className={`max-w-[45%] shrink-0 truncate rounded px-1.5 text-[10px] font-semibold ${
                      board.id === selectedId
                        ? 'bg-amber-500 text-slate-900'
                        : taker
                          ? active ? 'text-white/80' : 'text-slate-500'
                          : active ? 'text-amber-300' : 'text-emerald-700'
                    }`}
                  >
                    {tag}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Visor grande */}
      <div className="surface p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#d6d3c9] pb-3">
          <div>
            <h3 className="text-lg font-bold text-[#0f4c5c]">{viewed.nombre}</h3>
            <p className="text-sm text-slate-600">{status}</p>
          </div>
          <button
            type="button"
            onClick={() => onSelect(viewed.id)}
            disabled={disabled || Boolean(owner) || isMine}
            className="action-btn bg-emerald-700 px-4 py-2 text-white hover:bg-emerald-800"
          >
            Confirmar {viewed.nombre}
          </button>
        </div>
        <BoardGrid matrix={viewed.matrix} size="md" className="mx-auto max-w-md" />
      </div>
    </div>
  );
}
