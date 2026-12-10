import BoardGrid from './BoardGrid';

/** Modal de fin de partida: ganador, patrón ganador y regreso al inicio. */
export default function WinnerModal({ game, myId, onBack, onClose }) {
  const { winner, endReason, status } = game;
  const youWon = winner?.userId === myId;
  const winnerPlayer = winner ? game.players.find((p) => p.userId === winner.userId) : null;

  let title;
  let subtitle;
  if (status === 'cancelled') {
    title = 'Partida cancelada';
    subtitle = 'Todos los jugadores salieron de la sala.';
  } else if (endReason === 'deck' || endReason === 'deck_exhausted') {
    title = 'Se acabaron las cartas';
    subtitle = 'Nadie completó el patrón.';
  } else if (youWon) {
    title = '¡Lotería!';
    subtitle = '¡Ganaste la partida!';
  } else if (winner?.isBot) {
    title = '¡Lotería!';
    subtitle = 'La CPU ganó esta vez.';
  } else {
    title = '¡Lotería!';
    subtitle = `${winner?.username} ganó la partida.`;
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#1c2826]/60 p-4" role="dialog" aria-modal="true" aria-labelledby="winner-title">
      <div className="surface w-full max-w-md p-6 text-center">
        <h2 id="winner-title" className="text-2xl font-bold">
          {title}
        </h2>
        <p className="mt-1 text-slate-700">{subtitle}</p>

        {winner?.pattern && (
          <p className="mt-3 text-sm">
            Patrón ganador: <b>{winner.patternLabel}</b>
          </p>
        )}

        {winnerPlayer && winner.cells?.length > 0 && (
          <>
            <p className="mt-3 text-xs text-slate-600">
              {winnerPlayer.boardNombre ?? `PokéTabla #${winnerPlayer.boardId}`} de {winnerPlayer.username}
            </p>
            <BoardGrid matrix={winnerPlayer.matrix} marked={winnerPlayer.marked} highlight={winner.cells} size="xs" className="mx-auto mt-1 max-w-[200px]" />
          </>
        )}

        <div className="mt-5 flex gap-2">
          <button type="button" onClick={onBack} className="action-btn flex-1 bg-emerald-700 py-2 text-white hover:bg-emerald-800">
            Volver al inicio
          </button>
          <button type="button" onClick={onClose} className="action-btn border border-[#d6d3c9] bg-white px-4 py-2">
            Ver tablero
          </button>
        </div>
      </div>
    </div>
  );
}
