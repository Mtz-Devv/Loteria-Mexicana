import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';

/** Catálogo de cartas cargado desde GET /api/cards (nada de nombres ni versos en el frontend). */
const CardsContext = createContext({ cards: [], byId: new Map(), error: '' });

export function CardsProvider({ children }) {
  const { user } = useAuth();
  const [cards, setCards] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return undefined;
    const controller = new AbortController();
    api('/cards', { signal: controller.signal })
      .then(({ cards }) => setCards(cards))
      .catch((err) => err.name !== 'AbortError' && setError(err.message));
    return () => controller.abort();
  }, [user]);

  const value = useMemo(() => ({ cards, byId: new Map(cards.map((c) => [c.id, c])), error }), [cards, error]);
  return <CardsContext.Provider value={value}>{children}</CardsContext.Provider>;
}

export const useCards = () => useContext(CardsContext);

/** Resuelve una carta por id o casilla, combinada con el catálogo. */
export function useCard(cell) {
  const { byId } = useCards();
  if (cell == null) return null;
  if (typeof cell === 'object') return { ...byId.get(cell.id), ...cell };
  return byId.get(cell) ?? null;
}
