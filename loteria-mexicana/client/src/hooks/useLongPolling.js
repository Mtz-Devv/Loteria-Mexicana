import { useEffect, useRef, useState } from 'react';
import { gameApi } from '../api/client';

const ENDED = ['finished', 'cancelled'];

const sleep = (ms, signal) =>
  new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => { clearTimeout(t); resolve(); }, { once: true });
  });

/** Long Polling de la partida con reintentos y cancelación por AbortController. */
export function useLongPolling(gameId, { enabled = true, lastEventId = 0, onData, onFatalError } = {}) {
  const [connection, setConnection] = useState('idle'); // idle | connected | reconnecting | stopped
  const onDataRef = useRef(onData);
  const onFatalErrorRef = useRef(onFatalError);
  const initialIdRef = useRef(lastEventId);
  const cursorRef = useRef(0);

  useEffect(() => {
    onDataRef.current = onData;
    onFatalErrorRef.current = onFatalError;
    initialIdRef.current = lastEventId;
  });

  useEffect(() => {
    if (!enabled || !gameId) return undefined;
    const controller = new AbortController();
    const { signal } = controller;
    cursorRef.current = initialIdRef.current ?? 0; // eventos ya reflejados en el estado cargado
    let retries = 0;

    const poll = async () => {
      if (signal.aborted) return;
      try {
        const data = await gameApi.poll(gameId, cursorRef.current, signal);
        if (signal.aborted) return;
        retries = 0;
        setConnection('connected');
        if (data) {
          const maxEventId = Math.max(0, ...(data.events ?? []).map((e) => e.id));
          cursorRef.current = Math.max(cursorRef.current, data.lastEventId ?? maxEventId);
          onDataRef.current?.(data);
          if (ENDED.includes(data.game?.status)) {
            setConnection('stopped');
            return; // fin de la partida: se corta el ciclo
          }
        }
        poll(); // 200 o 204: relanza de inmediato (async → no crece la pila)
      } catch (err) {
        if (signal.aborted || err.name === 'AbortError') return;
        if ([401, 403, 404, 410].includes(err.status)) {
          setConnection('stopped');
          onFatalErrorRef.current?.(err);
          return;
        }
        retries += 1;
        setConnection('reconnecting');
        await sleep(Math.min(1000 * 2 ** (retries - 1), 10000), signal);
        poll();
      }
    };

    poll();
    return () => {
      controller.abort();
      setConnection('idle');
    };
  }, [gameId, enabled]);

  return { connection };
}
