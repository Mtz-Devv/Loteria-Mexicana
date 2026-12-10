import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { gameApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLongPolling } from '../hooks/useLongPolling';
import { checkWin, cellsToWin, patternLabel, toIndexSet } from '../lib/patterns';
import BoardGrid from '../components/BoardGrid';
import CallerPanel from '../components/CallerPanel';
import RivalsPanel from '../components/RivalsPanel';
import WaitingRoom from '../components/WaitingRoom';
import WinnerModal from '../components/WinnerModal';

const ENDED = ['finished', 'cancelled'];

/** Sala de una partida: espera → juego → final. */
export default function Room() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [game, setGame] = useState(null);
  const [feed, setFeed] = useState([]);
  const [fatalError, setFatalError] = useState('');
  const [toast, setToast] = useState(null);
  const [shakeIndex, setShakeIndex] = useState(null);
  const [boardShake, setBoardShake] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [starting, setStarting] = useState(false);
  const [botBusy, setBotBusy] = useState(false);
  const [changingBoardId, setChangingBoardId] = useState(null);
  const [modalOpen, setModalOpen] = useState(true);
  const toastTimer = useRef();

  // Solo aceptamos estados iguales o más nuevos (las respuestas pueden llegar desordenadas).
  const applyGame = useCallback((next) => {
    if (next) setGame((prev) => (!prev || prev.id !== next.id || next.lastEventId >= prev.lastEventId ? next : prev));
  }, []);

  const showToast = useCallback((text, type = 'info') => {
    clearTimeout(toastTimer.current);
    setToast({ text, type, key: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  // Carga inicial.
  useEffect(() => {
    const controller = new AbortController();
    setGame(null);
    setFeed([]);
    setFatalError('');
    setModalOpen(true);
    gameApi
      .get(id, controller.signal)
      .then(applyGame)
      .catch((err) => err.name !== 'AbortError' && setFatalError(err.message));
    return () => controller.abort();
  }, [id, applyGame]);

  // Reacciona a los eventos que llegan por Long Polling.
  const handlePoll = useCallback(
    ({ events = [], game: next }) => {
      applyGame(next);
      if (events.length === 0) return;
      setFeed((f) => [...f, ...events].slice(-40));

      let message = null;
      for (const e of events) {
        const p = e.payload ?? {};
        switch (e.type) {
          case 'player_joined':
            if (p.userId !== user.id) message = [p.isBot ? 'La CPU entró a la sala' : `${p.username} se unió a la sala`, 'info'];
            break;
          case 'player_left':
            message = [p.isBot ? 'La CPU salió de la sala' : `${p.username} salió de la sala`, 'info'];
            if (p.newHostId === user.id) message = ['Ahora eres el anfitrión: tú inicias la partida', 'info'];
            break;
          case 'board_changed':
            if (p.userId !== user.id) message = [`${p.username} cambió a la PokéTabla #${p.boardId}`, 'info'];
            break;
          case 'game_started':
            message = ['Comenzó la partida', 'info'];
            break;
          default:
            // Otros eventos se reflejan en data.game.
            break;
        }
      }
      if (message) showToast(...message);
    },
    [applyGame, showToast, user.id],
  );

  const ended = Boolean(game) && ENDED.includes(game.status);
  const { connection } = useLongPolling(id, {
    enabled: Boolean(game) && !ended,
    lastEventId: game?.lastEventId ?? 0,
    onData: handlePoll,
    onFatalError: (err) => setFatalError(err.message),
  });

  // ---------------------------------------------------------------- acciones

  const run = async (setBusy, action) => {
    setBusy(true);
    try {
      applyGame(await action());
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const changeBoard = async (boardId) => {
    setChangingBoardId(boardId);
    try {
      applyGame(await gameApi.changeBoard(id, boardId));
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setChangingBoardId(null);
    }
  };

  const startGame = () => run(setStarting, () => gameApi.start(id));
  const toggleBot = () => run(setBotBusy, () => (game.hasBot ? gameApi.removeBot(id) : gameApi.addBot(id)));

  const markCell = async (row, col, index) => {
    const me = game.players.find((p) => p.userId === user.id);
    if (game.status !== 'playing' || toIndexSet(me?.marked).has(index)) return;
    try {
      applyGame(await gameApi.mark(id, row, col));
    } catch (err) {
      if (err.code === 'NOT_CALLED') {
        setShakeIndex(index);
        navigator.vibrate?.(120);
        setTimeout(() => setShakeIndex((i) => (i === index ? null : i)), 460);
      }
      showToast(err.message, 'error');
    }
  };

  const claimLoteria = async () => {
    setClaiming(true);
    try {
      applyGame(await gameApi.loteria(id));
    } catch (err) {
      setBoardShake(true);
      setTimeout(() => setBoardShake(false), 460);
      showToast(err.message, 'error');
    } finally {
      setClaiming(false);
    }
  };

  const leave = async () => {
    if (!ended) {
      const msg = game?.status === 'playing' ? '¿Seguro que quieres abandonar la partida?' : '¿Salir de la sala?';
      if (!window.confirm(msg)) return;
      await gameApi.leave(id).catch(() => {});
    }
    navigate('/inicio');
  };

  // ------------------------------------------------------------------ render

  if (fatalError && !game) {
    return <ErrorPanel message={fatalError} />;
  }
  if (!game) {
    return <p className="py-20 text-center font-semibold text-[#0f4c5c]">Cargando...</p>;
  }

  const me = game.players.find((p) => p.userId === user.id);
  if (!me && !ended) return <ErrorPanel message={fatalError || 'Ya no estás en esta partida.'} />;

  const isHost = game.hostId === user.id;
  const rivals = game.players.filter((p) => p.userId !== user.id);

  return (
    <div className="space-y-4">
      {/* Barra superior */}
      <div className="surface flex flex-wrap items-center gap-x-5 gap-y-2 border-l-4 border-l-[#0f4c5c] px-4 py-3 text-sm">
        <span className="text-base font-bold text-[#0f4c5c]">{game.mode === 'pve' ? 'Partida contra CPU' : `Sala ${game.roomCode}`}</span>
        <span className="text-slate-600">
          Jugadores: <b className="text-[#1c2826]">{game.playerCount}/{game.maxPlayers}</b>
        </span>
        <span className="text-slate-600">
          Patrón: <b className="text-[#1c2826]">{patternLabel(game.winPattern)}</b>
        </span>
        {isHost && game.mode !== 'pve' && <span className="rounded bg-amber-500 px-2 py-0.5 text-xs font-semibold text-slate-900">Anfitrión</span>}
        <span
          className={`ml-auto rounded px-2 py-0.5 text-xs font-semibold ${connection === 'connected' ? 'bg-emerald-700 text-white' : 'bg-[#f5f2eb] text-slate-600'}`}
          title="Estado del Long Polling"
        >
          {connection === 'connected' ? 'En vivo' : connection === 'reconnecting' ? 'Reconectando...' : ended ? 'Partida terminada' : 'Conectando...'}
        </span>
        <button type="button" onClick={leave} className="action-btn border border-[#d6d3c9] bg-white px-3 py-1 hover:bg-[#faf9f6]">
          {ended ? 'Inicio' : game.status === 'waiting' ? 'Salir de la sala' : 'Abandonar'}
        </button>
      </div>

      {toast && (
        <p
          key={toast.key}
          role="status"
          className={`rounded border px-4 py-2 text-sm ${toast.type === 'error' ? 'border-red-300 bg-red-50 text-red-800' : 'border-[#0f4c5c]/30 bg-[#0f4c5c]/5 text-[#0f4c5c]'}`}
        >
          {toast.text}
        </p>
      )}

      {game.status === 'waiting' ? (
        <WaitingRoom
          game={game}
          me={me}
          isHost={isHost}
          onChangeBoard={changeBoard}
          changingBoardId={changingBoardId}
          onStart={startGame}
          starting={starting}
          onToggleBot={toggleBot}
          botBusy={botBusy}
          showToast={showToast}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)_280px]">
          <CallerPanel
            currentCard={game.currentCard}
            calledCards={game.calledCards}
            totalCards={game.totalCards}
            status={game.status}
          />

          {me ? (
            <MyBoard
              game={game}
              me={me}
              onMark={markCell}
              onClaim={claimLoteria}
              claiming={claiming}
              shakeIndex={shakeIndex}
              boardShake={boardShake}
              myId={user.id}
            />
          ) : (
            <section className="surface grid place-items-center p-6 text-slate-600">Ya no estás en esta partida.</section>
          )}

          <RivalsPanel rivals={rivals} winPattern={game.winPattern} hostId={game.mode === 'pve' ? null : game.hostId} feed={feed} myId={user.id} />
        </div>
      )}

      {ended && modalOpen && <WinnerModal game={game} myId={user.id} onBack={() => navigate('/inicio')} onClose={() => setModalOpen(false)} />}
    </div>
  );
}

function MyBoard({ game, me, onMark, onClaim, claiming, shakeIndex, boardShake, myId }) {
  const playing = game.status === 'playing';
  const readyToWin = playing && Boolean(checkWin(me.marked, game.winPattern));
  const missing = cellsToWin(me.marked, game.winPattern);
  const winningCells = game.winner?.userId === myId ? game.winner.cells : [];

  return (
    <section className={`surface p-4 ${boardShake ? 'border-red-600' : ''}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-[#0f4c5c]">Tu tablero: {me.boardNombre ?? `PokéTabla #${me.boardId}`}</h2>
        <span className="text-sm text-slate-600">
          Marcadas: {me.markedCount ?? toIndexSet(me.marked).size}/16 · {missing === 0 ? 'patrón completo' : `te faltan ${missing}`}
        </span>
      </div>

      <BoardGrid
        matrix={me.matrix}
        marked={me.marked}
        highlight={winningCells}
        onCellClick={playing ? onMark : undefined}
        shakeIndex={shakeIndex}
        className="mx-auto max-w-xl"
      />

      {playing && (
        <p className="mt-3 text-center text-sm text-slate-600">
          Haz clic en una carta cuando el cantador la diga para marcarla.
          {game.autoWin && ' La victoria se revisa sola al completar el patrón.'}
        </p>
      )}

      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={onClaim}
          disabled={!playing || claiming}
          className={`action-btn px-10 py-2.5 text-lg ${readyToWin ? 'bg-emerald-700 text-white hover:bg-emerald-800' : 'bg-amber-500 text-slate-900 hover:bg-amber-400'}`}
        >
          ¡Lotería!
        </button>
      </div>
    </section>
  );
}

function ErrorPanel({ message }) {
  return (
    <div className="surface mx-auto mt-10 max-w-md p-6 text-center">
      <p className="text-slate-700">{message}</p>
      <Link to="/inicio" className="action-btn mt-4 inline-block bg-emerald-700 px-4 py-2 text-white hover:bg-emerald-800">
        Volver al inicio
      </Link>
    </div>
  );
}
