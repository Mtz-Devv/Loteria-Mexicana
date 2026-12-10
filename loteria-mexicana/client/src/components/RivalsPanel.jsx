import BoardGrid from './BoardGrid';
import { cellsToWin } from '../lib/patterns';
import { eventText } from '../lib/events';

/** Rivales en tiempo real (mini tablero + progreso) y registro de eventos. */
export default function RivalsPanel({ rivals, winPattern, hostId, feed, myId }) {
  return (
    <section className="surface flex flex-col gap-3 p-4">
      <h2 className="text-lg font-bold text-[#0f4c5c]">Rivales {rivals.length > 0 && `(${rivals.length})`}</h2>

      {rivals.length === 0 && <p className="text-sm text-slate-600">Juegas solo contra el cantador.</p>}

      <ul className="space-y-3">
        {rivals.map((r) => {
          const missing = cellsToWin(r.marked, winPattern);
          return (
            <li key={r.userId} className="rounded border border-[#d6d3c9] p-2">
              <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                <span className="truncate font-semibold">
                  {r.username}
                  {r.isBot && ' (CPU)'}
                  {r.userId === hostId && ' (anfitrión)'}
                </span>
                <span className="shrink-0 text-xs text-slate-600">{r.boardNombre ?? `PokéTabla #${r.boardId}`}</span>
              </div>
              <div className="flex items-center gap-3">
                <BoardGrid matrix={r.matrix} marked={r.marked} size="xs" className="w-24 shrink-0" />
                <div className="text-xs text-slate-700">
                  <p>Marcadas: {r.markedCount}/16</p>
                  <p className={missing <= 1 ? 'font-semibold text-amber-700' : ''}>
                    {missing === 0 ? '¡Ya completó el patrón!' : missing === 1 ? 'Le falta 1' : `Le faltan ${missing}`}
                  </p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {feed.length > 0 && (
        <div className="border-t border-[#d6d3c9] pt-2">
          <h3 className="mb-1 text-sm font-semibold">Eventos</h3>
          <ul className="max-h-44 space-y-1 overflow-y-auto text-xs text-slate-700" aria-live="polite">
            {[...feed].reverse().slice(0, 12).map((e) => (
              <li key={e.id}>{eventText(e, myId)}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
