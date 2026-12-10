import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, gameApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BoardGallery from '../components/BoardGallery';
import BoardGrid from '../components/BoardGrid';
import { PATTERNS } from '../lib/patterns';

const MAX_PLAYERS = 5;

/** Mensajes claros para los errores al unirse. */
function joinErrorMessage(err, code) {
  if (err.status === 404) return `No existe ninguna partida con el código ${code}.`;
  if (err.status === 409) {
    if (err.code === 'ROOM_FULL') return err.message || `La sala está llena (máximo ${MAX_PLAYERS} entrenadores).`;
    if (err.code === 'ALREADY_STARTED') return 'Esa partida ya inició, ya no se puede entrar.';
    if (err.code === 'BOARD_TAKEN') return err.message || 'Esa PokéTabla ya está ocupada.';
  }
  return err.message;
}

const selectClass = 'w-full rounded border border-[#d6d3c9] bg-[#faf9f6] px-3 py-2 text-sm focus:border-[#0f4c5c] focus:outline-none';

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [maxPlayers, setMaxPlayers] = useState(MAX_PLAYERS);
  const [winPattern, setWinPattern] = useState('any');
  const [autoWin, setAutoWin] = useState(true);
  const [roomCode, setRoomCode] = useState('');
  const [busy, setBusy] = useState(null); // 'pvp' | 'pve' | 'join'
  const [createError, setCreateError] = useState('');
  const [joinError, setJoinError] = useState('');
  const [boards, setBoards] = useState([]);
  const [boardsError, setBoardsError] = useState('');
  const [selectedBoardId, setSelectedBoardId] = useState(null); // null = Aleatoria, o 1..15
  const [pickerOpen, setPickerOpen] = useState(false);

  // Las 15 PokéTablas (matrices 4x4) para elegir antes de crear la partida.
  useEffect(() => {
    const controller = new AbortController();
    api('/boards', { signal: controller.signal })
      .then(({ boards }) => setBoards(boards))
      .catch((err) => err.name !== 'AbortError' && setBoardsError(err.message));
    return () => controller.abort();
  }, []);

  // Cierra el selector con Escape.
  useEffect(() => {
    if (!pickerOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setPickerOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pickerOpen]);

  const selectedBoard = boards.find((b) => b.id === selectedBoardId) ?? null;

  const create = async (mode) => {
    setCreateError('');
    setBusy(mode);
    try {
      const base = mode === 'pve' ? { mode, winPattern, autoWin } : { mode, maxPlayers, winPattern, autoWin };
      const options = { ...base, ...(selectedBoardId && { boardId: selectedBoardId }) };
      const game = await gameApi.create(options);
      navigate(`/partida/${game.id}`);
    } catch (err) {
      setCreateError(err.message);
      setBusy(null);
    }
  };

  const join = async (e) => {
    e.preventDefault();
    if (roomCode.length !== 6) return setJoinError('El código tiene 6 caracteres.');
    setJoinError('');
    setBusy('join');
    try {
      const game = await gameApi.join(roomCode);
      navigate(`/partida/${game.id}`);
    } catch (err) {
      setJoinError(joinErrorMessage(err, roomCode));
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-[#d6d3c9] pb-4">
        <h1 className="text-2xl font-bold text-[#0f4c5c]">Hola, {user.username}</h1>
        <p className="mt-1 text-sm text-slate-600">Crea una sala, juega contra la CPU o únete con un código.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Crear partida */}
        <section className="surface">
          <h2 className="border-b border-[#d6d3c9] px-5 py-3 text-lg font-bold text-[#0f4c5c]">Crear partida</h2>

          <div className="space-y-5 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-semibold">Patrón ganador</span>
                <select className={selectClass} value={winPattern} onChange={(e) => setWinPattern(e.target.value)}>
                  {PATTERNS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} ({p.hint})
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-semibold">Máximo de jugadores</span>
                <select className={selectClass} value={maxPlayers} onChange={(e) => setMaxPlayers(Number(e.target.value))}>
                  {Array.from({ length: MAX_PLAYERS }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-xs text-slate-500">Solo aplica a la sala PvP.</span>
              </label>
            </div>

            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" checked={autoWin} onChange={(e) => setAutoWin(e.target.checked)} className="mt-0.5 accent-[#0f4c5c]" />
              <span>
                <b>Victoria automática.</b> Si la desactivas, hay que presionar el botón "¡Lotería!" para ganar.
              </span>
            </label>

            {/* Tablero para la partida (PvP y contra CPU) */}
            <div className="flex flex-wrap items-center gap-4 rounded border border-[#d6d3c9] bg-[#faf9f6] p-3">
              <div className="grid w-24 shrink-0 place-items-center">
                {selectedBoard ? (
                  <BoardGrid matrix={selectedBoard.matrix} size="xs" className="w-full" />
                ) : (
                  <div className="grid aspect-square w-full place-items-center rounded border border-dashed border-[#d6d3c9] text-2xl text-slate-400" aria-hidden>
                    ?
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <p className="text-xs uppercase tracking-wide text-slate-500">Tablero seleccionado</p>
                <p className="text-sm font-semibold">{selectedBoard ? selectedBoard.nombre : 'Aleatoria (cualquiera de las 15)'}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    disabled={boards.length === 0}
                    className="action-btn border border-[#0f4c5c] bg-white px-3 py-1 text-sm text-[#0f4c5c] hover:bg-[#0f4c5c]/5"
                  >
                    Elegir tablero (15)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedBoardId(null)}
                    disabled={selectedBoardId === null}
                    className="action-btn border border-[#d6d3c9] bg-white px-3 py-1 text-sm hover:bg-[#faf9f6]"
                  >
                    Aleatoria
                  </button>
                </div>
                {boardsError && <p role="alert" className="text-xs text-red-800">No se pudieron cargar los tableros: {boardsError}</p>}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={() => create('pvp')} disabled={busy !== null} className="action-btn bg-emerald-700 px-4 py-2.5 text-white hover:bg-emerald-800">
                {busy === 'pvp' ? 'Creando sala...' : 'Crear sala (PvP)'}
              </button>
              <button type="button" onClick={() => create('pve')} disabled={busy !== null} className="action-btn bg-[#0f4c5c] px-4 py-2.5 text-white hover:bg-[#0b3a47]">
                {busy === 'pve' ? 'Preparando...' : 'Jugar contra CPU (PvE)'}
              </button>
            </div>

            {createError && (
              <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
                {createError}
              </p>
            )}
          </div>
        </section>

        {/* Unirse con código */}
        <form onSubmit={join} className="surface self-start" noValidate>
          <h2 className="border-b border-[#d6d3c9] px-5 py-3 text-lg font-bold text-[#0f4c5c]">Unirse a una sala</h2>
          <div className="flex flex-col gap-3 p-5">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">Código de la sala (6 caracteres)</span>
              <input
                value={roomCode}
                onChange={(e) => {
                  setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
                  setJoinError('');
                }}
                placeholder="K7M9P2"
                autoComplete="off"
                className="w-full rounded border border-[#d6d3c9] bg-[#faf9f6] px-3 py-2 text-center font-mono text-lg uppercase tracking-widest focus:border-[#0f4c5c] focus:outline-none"
              />
            </label>
            {joinError && (
              <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
                {joinError}
              </p>
            )}
            <button type="submit" disabled={busy !== null || roomCode.length !== 6} className="action-btn bg-amber-500 py-2 text-slate-900 hover:bg-amber-400">
              {busy === 'join' ? 'Entrando...' : 'Unirse a la sala'}
            </button>
            <p className="text-xs text-slate-500">El tablero se asigna solo y puedes cambiarlo en la sala de espera.</p>
          </div>
        </form>
      </div>

      {pickerOpen && (
        <div
          className="fixed inset-0 z-40 overflow-y-auto bg-[#1c2826]/60 p-4"
          onClick={() => setPickerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="board-picker-title"
        >
          <div className="surface mx-auto my-8 w-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-4 border-b border-[#d6d3c9] px-5 py-3">
              <h2 id="board-picker-title" className="text-lg font-bold text-[#0f4c5c]">
                Elige tu tablero
              </h2>
              <button type="button" onClick={() => setPickerOpen(false)} className="action-btn border border-[#d6d3c9] bg-white px-3 py-1 text-sm hover:bg-[#faf9f6]">
                Cerrar
              </button>
            </div>
            <div className="p-5">
              <BoardGallery
                boards={boards}
                selectedId={selectedBoardId}
                onSelect={(id) => {
                  setSelectedBoardId(id);
                  setPickerOpen(false);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
