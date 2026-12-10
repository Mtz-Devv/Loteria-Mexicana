import { patternLabel } from './patterns';

/** Convierte un evento del Long Polling en un texto para el registro de eventos (datos tomados del payload). */
export function eventText(event, myId) {
  const p = event.payload ?? {};
  // game_won puede traer el ganador anidado en p.winner.
  const actor = event.type === 'game_won' ? (p.winner ?? p) : p;
  const name = actor.userId === myId ? `${actor.username} (tú)` : actor.isBot ? `${actor.username} (CPU)` : actor.username;
  switch (event.type) {
    case 'player_joined':
      return `${name} entró a la sala`;
    case 'player_left':
      return `${name} salió de la sala${p.newHostId ? ' (hay nuevo anfitrión)' : ''}`;
    case 'board_changed':
      return `${name} cambió a la PokéTabla #${p.boardId}`;
    case 'game_started':
      return 'Comenzó la partida';
    case 'card_called': {
      const cardId = p.cardId ?? p.card?.id;
      const nombre = p.nombre ?? p.card?.nombre;
      const tipo = p.tipo ?? p.card?.tipo;
      return `Carta cantada: #${cardId} ${nombre}${tipo ? ` (${tipo})` : ''}`;
    }
    case 'card_marked':
      return `${name} marcó ${p.nombre ?? p.card?.nombre ?? 'una carta'}`;
    case 'game_won':
      return `¡Lotería! ${name} ganó con ${actor.patternLabel ?? actor.label ?? patternLabel(actor.pattern)}`;
    case 'deck_exhausted':
      return 'Se acabaron las cartas';
    case 'game_cancelled':
      return 'La partida se canceló';
    default:
      return event.type;
  }
}
