import { useState } from 'react';
import LoteriaCard from './LoteriaCard';

/** El Cantador: carta actual + historial. */
export default function CallerPanel({ currentCard, calledCards, totalCards, status }) {
  const [showAll, setShowAll] = useState(false);
  const history = calledCards.slice(0, -1).reverse(); // sin la actual, la más reciente primero

  return (
    <section className="surface flex flex-col p-4" aria-live="polite">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold text-[#0f4c5c]">Cantador</h2>
      </div>

      <div className="mx-auto w-40 sm:w-48">
        {currentCard ? (
          <LoteriaCard key={currentCard.id} card={currentCard} size="lg" />
        ) : (
          <div className="grid aspect-[5/7] place-items-center rounded border border-dashed border-[#d6d3c9] bg-[#faf9f6] p-4 text-center text-sm text-slate-600">
            {status === 'waiting' ? 'Esperando jugadores...' : 'La partida está por comenzar...'}
          </div>
        )}
      </div>

      {currentCard && (
        <div className="mt-3 text-center">
          <p className="text-xl font-bold">
            #{currentCard.id} {currentCard.nombre}
          </p>
          {currentCard.tipo && <p className="text-sm text-slate-600">Tipo: {currentCard.tipo}</p>}
          {currentCard.verso && <p className="mt-2 rounded bg-[#f5f2eb] px-3 py-2 text-sm italic">"{currentCard.verso}"</p>}
        </div>
      )}

      <p className="mt-3 text-sm font-semibold">
        Cartas cantadas {calledCards.length} / {totalCards}
      </p>

      <div className="mt-2 grid grid-cols-6 gap-1 lg:grid-cols-4">
        {(showAll ? history : history.slice(0, 8)).map((id) => (
          <LoteriaCard key={id} card={id} size="xs" />
        ))}
        {history.length === 0 && <p className="col-span-full text-xs text-slate-500">Aquí aparecerán las cartas que ya salieron.</p>}
      </div>
      {history.length > 8 && (
        <button type="button" onClick={() => setShowAll((s) => !s)} className="mt-2 text-left text-sm text-[#0f4c5c] underline">
          {showAll ? 'Ver menos' : `Ver todas (${history.length})`}
        </button>
      )}
    </section>
  );
}
