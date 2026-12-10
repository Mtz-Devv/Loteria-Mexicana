import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import BoardGallery from './BoardGallery';
import { patternLabel } from '../lib/patterns';

/** Sala de espera: código, jugadores en tiempo real, tablero, CPU e inicio por el anfitrión. */
export default function WaitingRoom({ game, me, isHost, onChangeBoard, changingBoardId, onStart, starting, onToggleBot, botBusy, showToast }) {
  const [boards, setBoards] = useState([]);
  const [boardsError, setBoardsError] = useState('');
  const [copied, setCopied] = useState(false);
  const host = game.players.find((p) => p.userId === game.hostId);
  const roomFull = game.playerCount >= game.maxPlayers;

  useEffect(() => {
    const controller = new AbortController();
    api('/boards', { signal: controller.signal })
      .then(({ boards }) => setBoards(boards))
      .catch((err) => err.name !== 'AbortError' && setBoardsError(err.message));
    return () => controller.abort();
  }, []);

  // Tableros ocupados por los demás → deshabilitados.
  const takenBy = useMemo(
    () => new Map(game.players.filter((p) => p.userId !== me.userId).map((p) => [p.boardId, p.username])),
    [game.players, me.userId],
  );

  const copyCode = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(game.roomCode);
      } else {
        // Fallback si Clipboard API no está disponible (http).
        const textarea = document.createElement('textarea');
        textarea.value = game.roomCode;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(textarea);
        if (!ok) throw new Error('execCommand copy failed');
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      showToast('No se pudo copiar; compártelo a mano.', 'error');
    }
  };

  const shareCode = async () => {
    try {
      await navigator.share({
        title: 'Lotería Pokémon',
        text: `Únete a mi partida de Lotería Pokémon con el código ${game.roomCode}`,
        url: window.location.origin,
      });
    } catch {
      /* el usuario canceló */
    }
  };

  const slots =Array.from({ length: game.maxPlayers }, (_, i) => game.players[i] ?? null);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Código y configuración */}
        <section className="surface p-5">
          <h2 className="text-lg font-bold text-[#0f4c5c]">Código de la sala</h2>
          <p className="mt-2 select-all font-mono text-4xl font-bold tracking-widest text-[#0f4c5c]" aria-label={`Código ${game.roomCode.split('').join(' ')}`}>
            {game.roomCode}
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={copyCode} className="action-btn border border-[#d6d3c9] bg-white px-3 py-1 text-sm hover:bg-[#faf9f6]">
              {copied ? 'Copiado' : 'Copiar código'}
            </button>
            {typeof navigator.share === 'function' && (
              <button type="button" onClick={shareCode} className="action-btn border border-[#d6d3c9] bg-white px-3 py-1 text-sm hover:bg-[#faf9f6]">
                Compartir
              </button>
            )}
          </div>
          <ul className="mt-4 space-y-1 text-sm text-slate-700">
            <li>Patrón ganador: {patternLabel(game.winPattern)}</li>
            <li>Victoria automática: {game.autoWin ? 'Sí' : 'No (hay que presionar "¡Lotería!")'}</li>
          </ul>
        </section>

        {/* Jugadores */}
        <section className="surface p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0f4c5c]">Jugadores</h2>
            <span className="text-sm text-slate-600" aria-live="polite">
              {game.playerCount} / {game.maxPlayers}
            </span>
          </div>
          <ul className="space-y-2">
            {slots.map((p, i) =>
              p ? (
                <li key={p.userId} className={`rounded border px-3 py-2 text-sm ${p.userId === me.userId ? 'border-[#0f4c5c]/40 bg-[#0f4c5c]/5' : 'border-[#d6d3c9]'}`}>
                  <span className="font-semibold">{p.username}</span>
                  {p.userId === me.userId && ' (tú)'}
                  {p.isBot && ' (CPU)'}
                  {p.isHost && ' (anfitrión)'}
                  <span className="block text-xs text-slate-600">{p.boardNombre ?? `PokéTabla #${p.boardId}`}</span>
                </li>
              ) : (
                <li key={`empty-${i}`} className="rounded border border-dashed border-[#d6d3c9] px-3 py-2 text-sm text-slate-400">
                  Lugar libre
                </li>
              ),
            )}
          </ul>

          <div className="mt-4 space-y-2">
            {isHost ? (
              <>
                {/* Agregar / quitar a la CPU */}
                {game.hasBot ? (
                  <button type="button" onClick={onToggleBot} disabled={botBusy} className="action-btn w-full border border-[#d6d3c9] bg-white py-2 text-sm">
                    {botBusy ? 'Un momento...' : 'Quitar CPU'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onToggleBot}
                    disabled={botBusy || roomFull}
                    title={roomFull ? 'La sala está llena' : undefined}
                    className="action-btn w-full bg-[#0f4c5c] py-2 text-sm text-white hover:bg-[#0b3a47]"
                  >
                    {botBusy ? 'Un momento...' : roomFull ? 'Sala llena: no cabe la CPU' : 'Agregar CPU'}
                  </button>
                )}
                <button type="button" onClick={onStart} disabled={!game.canStart || starting} className="action-btn w-full bg-emerald-700 py-2 text-white hover:bg-emerald-800">
                  {starting ? 'Iniciando...' : 'Iniciar partida'}
                </button>
                <p className="text-xs text-slate-500">
                  {game.playerCount === 1 ? 'Puedes jugar solo, agregar a la CPU o esperar a más jugadores.' : 'Inicia cuando estén todos.'}
                </p>
              </>
            ) : (
              <p className="rounded bg-[#f5f2eb] p-3 text-center text-sm text-slate-700">
                Esperando a que {host?.username ?? 'el anfitrión'} inicie la partida...
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Selección de tablero */}
      <section className="surface p-5">
        <h2 className="text-lg font-bold text-[#0f4c5c]">Elige tu tablero</h2>
        <p className="mb-4 text-sm text-slate-600">
          Tienes la <b>{me.boardNombre ?? `PokéTabla #${me.boardId}`}</b>. Los tableros ocupados por otros jugadores no se pueden elegir.
        </p>
        {boardsError ? (
          <p className="text-sm text-red-800">{boardsError}</p>
        ) : boards.length === 0 ? (
          <p className="text-sm text-slate-600">Cargando tableros...</p>
        ) : (
          <BoardGallery boards={boards} selectedId={me.boardId} onSelect={onChangeBoard} takenBy={takenBy} busyId={changingBoardId} disabled={changingBoardId !== null} />
        )}
      </section>
    </div>
  );
}
